import { useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import Avatar from "../../components/Avatar";
import ConfirmDialog from "../../components/ConfirmDialog";
import MemberActionMenu from "../../components/MemberActionMenu";
import PollCard from "../../components/PollCard";
import ScreenHeader from "../../components/ScreenHeader";
import SectionLabel from "../../components/SectionLabel";
import TextLink from "../../components/TextLink";
import TripSectionNav from "../../components/TripSectionNav";
import { describeDates, describeDestination } from "../../components/TripCard";
import TripCover from "../../components/TripCover";
import TripInfoRow from "../../components/TripInfoRow";
import { colors, fonts, spacing } from "../../constants/theme";
import useAuth from "../../hooks/useAuth";
import { useTrip } from "../../hooks/useTrips";
import useTripExpenses from "../../hooks/useTripExpenses";
import {
  areAllExpensesSettled,
  countUnsettledExpensesForParticipant,
} from "../../data/expensesStore";
import { getTripChatId } from "../../services/chatService";
import {
  acceptInvitation,
  addPollOption,
  canLeaveTrip,
  canRemoveMember,
  castVote,
  closePoll,
  createCustomPoll,
  closeTrip,
  declineInvitation,
  leaveTrip,
  removeMember,
} from "../../services/tripService";
import NewPollSheet from "./NewPollSheet";
import SuggestOptionSheet from "./SuggestOptionSheet";

function confirmDestructive(title, message, confirmLabel, onConfirm) {
  if (Platform.OS === "web") {
    if (globalThis.confirm?.(`${title} ${message}`)) {
      onConfirm();
    }
    return;
  }
  Alert.alert(title, message, [
    { text: "Cancel", style: "cancel" },
    { text: confirmLabel, style: "destructive", onPress: onConfirm },
  ]);
}

const ROLE_LABELS = {
  owner: "Organizer",
  member: "Joined",
  invited: "Invited",
};

export default function TripDetailsScreen({ navigation, route }) {
  const { tripId } = route.params;
  const { user } = useAuth();
  const trip = useTrip(tripId);
  useTripExpenses(trip);
  const activeMemberIds = (trip?.members ?? [])
    .filter((member) => member.role !== "invited")
    .map((member) => member.id);
  const expensesSettled = areAllExpensesSettled(tripId, activeMemberIds);
  const unsettledExpenseCount = countUnsettledExpensesForParticipant(
    tripId,
    user.id,
  );
  const [suggestPollId, setSuggestPollId] = useState(null);
  const [newPollOpen, setNewPollOpen] = useState(false);
  const [busyPollId, setBusyPollId] = useState(null);
  const [error, setError] = useState(null);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteError, setInviteError] = useState(null);
  const [leaving, setLeaving] = useState(false);
  const [leaveError, setLeaveError] = useState(null);
  const [selectedMember, setSelectedMember] = useState(null);
  const [memberError, setMemberError] = useState(null);
  const [tripCloseError, setTripCloseError] = useState(null);
  const [endTripConfirmOpen, setEndTripConfirmOpen] = useState(false);

  if (!trip) {
    if (leaving) {
      return <SafeAreaView style={styles.safeArea} />;
    }
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScreenHeader title="Trip" onBack={() => navigation.goBack()} />
        <Text style={styles.missing}>This trip is no longer available.</Text>
      </SafeAreaView>
    );
  }

  const isOwner = trip.ownerId === user.id;
  const myRole = trip.members.find((member) => member.id === user.id)?.role;
  const isInvited = myRole === "invited";
  const ownerName =
    trip.members.find((member) => member.id === trip.ownerId)?.name ??
    "The organizer";
  const openPolls = trip.polls.filter((poll) => poll.status === "open");
  const closedPolls = trip.polls.filter((poll) => poll.status === "closed");
  const suggestPoll =
    trip.polls.find((poll) => poll.id === suggestPollId) ?? null;

  const runPollAction = async (pollId, action) => {
    setBusyPollId(pollId);
    setError(null);
    try {
      await action();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusyPollId(null);
    }
  };

  const handleAccept = async () => {
    setInviteBusy(true);
    setInviteError(null);
    try {
      await acceptInvitation(trip.id, user.id);
    } catch {
      setInviteError("Could not accept the invitation. Please try again.");
    } finally {
      setInviteBusy(false);
    }
  };

  const handleDecline = () => {
    // po zapisie user traci prawo odczytu tripu, więc wychodzimy wcześniej
    const decline = () => {
      navigation.goBack();
      declineInvitation(trip.id, user.id).catch(() => {});
    };
    const message = `You won't be able to see "${trip.name}" anymore.`;

    // Alert.alert z przyciskami nie działa na webie
    if (Platform.OS === "web") {
      if (globalThis.confirm?.(`Decline invitation? ${message}`)) {
        decline();
      }
      return;
    }
    Alert.alert("Decline invitation?", message, [
      { text: "Cancel", style: "cancel" },
      { text: "Decline", style: "destructive", onPress: decline },
    ]);
  };

  const canLeave = canLeaveTrip(trip, user.id);
  const leaveBlocked =
    unsettledExpenseCount === null || unsettledExpenseCount > 0;

  const handleLeave = () => {
    if (unsettledExpenseCount === null || unsettledExpenseCount > 0) {
      setLeaveError(
        unsettledExpenseCount === null
          ? "Checking your expense settlement status. Please try again."
          : "Settle all expenses assigned to you before leaving this trip.",
      );
      return;
    }
    const leave = async () => {
      setLeaving(true);
      setLeaveError(null);
      try {
        const remainingUnsettled = countUnsettledExpensesForParticipant(
          trip.id,
          user.id,
        );
        if (remainingUnsettled === null || remainingUnsettled > 0) {
          setLeaving(false);
          setLeaveError(
            "Settle all expenses assigned to you before leaving this trip.",
          );
          return;
        }
        await leaveTrip(trip.id, user.id);
        navigation.popTo("Main", { screen: "Trips" });
      } catch {
        setLeaving(false);
        setLeaveError("Could not leave the trip. Please try again.");
      }
    };
    confirmDestructive(
      `Leave "${trip.name}"?`,
      "You'll lose access to this trip and its group chat. The organizer can invite you again later.",
      "Leave trip",
      leave,
    );
  };

  const handleConfirmEndTrip = async () => {
    setEndTripConfirmOpen(false);
    if (!areAllExpensesSettled(tripId, activeMemberIds)) {
      setTripCloseError("Settle all trip expenses before ending this trip.");
      return;
    }

    setTripCloseError(null);
    try {
      await closeTrip(tripId);
      navigation.navigate("Main", { screen: "Trips" });
    } catch {
      setTripCloseError("Could not end the trip. Please try again.");
    }
  };

  const openProfile = (memberId) =>
    navigation.navigate("UserProfile", {
      userId: memberId,
      showBackButton: true,
    });

  const handleMemberPress = (member) => {
    if (canRemoveMember(trip, user.id, member)) {
      setSelectedMember(member);
      return;
    }
    openProfile(member.id);
  };

  const handleRemoveMember = () => {
    const member = selectedMember;
    setSelectedMember(null);
    if (!member) {
      return;
    }
    const invited = member.role === "invited";
    const remove = async () => {
      setMemberError(null);
      try {
        await removeMember(trip.id, user.id, member.id);
      } catch {
        setMemberError(
          invited
            ? "Could not cancel the invitation. Please try again."
            : "Could not remove this person. Please try again.",
        );
      }
    };
    confirmDestructive(
      invited
        ? `Cancel ${member.name}'s invitation?`
        : `Remove ${member.name} from the trip?`,
      invited
        ? "They won't be able to join unless you invite them again."
        : "They'll lose access to this trip and its group chat. Their votes in open polls will be removed.",
      invited ? "Cancel invitation" : "Remove",
      remove,
    );
  };

  const renderPoll = (poll) => (
    <PollCard
      key={poll.id}
      poll={poll}
      userId={user.id}
      canClose={isOwner}
      readOnly={isInvited}
      busy={busyPollId === poll.id}
      onVote={(optionId) =>
        runPollAction(poll.id, () =>
          castVote(trip.id, poll.id, optionId, user.id),
        )
      }
      onSuggest={() => setSuggestPollId(poll.id)}
      onClose={() => runPollAction(poll.id, () => closePoll(trip.id, poll.id))}
    />
  );

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
      <ScreenHeader title={trip.name} onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <TripCover cover={trip.cover} size={88} />
          <Text style={styles.name}>{trip.name}</Text>
          {trip.description ? (
            <Text style={styles.description}>{trip.description}</Text>
          ) : null}
        </View>

        <TripSectionNav
          activeSection="trip"
          onSelectTrip={() => {}}
          onSelectExpenses={
            isInvited
              ? undefined
              : () => navigation.navigate("Expenses", { tripId: trip.id })
          }
          onOpenChat={
            isInvited
              ? undefined
              : () =>
                  navigation.navigate("Main", {
                    screen: "Chats",
                    params: {
                      openChatId: getTripChatId(trip.id),
                      returnToTripId: trip.id,
                    },
                  })
          }
        />

        {isInvited ? (
          <View style={styles.inviteBanner}>
            <Text style={styles.inviteText}>
              {ownerName} invited you. Accept to join the trip, chat and vote.
            </Text>
            {inviteError ? (
              <Text style={styles.error}>{inviteError}</Text>
            ) : null}
            <View style={styles.inviteActions}>
              <Pressable
                accessibilityRole="button"
                disabled={inviteBusy}
                onPress={handleAccept}
                style={[
                  styles.acceptButton,
                  inviteBusy && styles.disabledAction,
                ]}
              >
                <Text style={styles.acceptButtonLabel}>Accept</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={inviteBusy}
                onPress={handleDecline}
                style={[
                  styles.declineButton,
                  inviteBusy && styles.disabledAction,
                ]}
              >
                <Text style={styles.declineButtonLabel}>Decline</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        <View style={styles.card}>
          <View style={styles.destinationRow}>
            <View style={styles.destinationInfo}>
              <TripInfoRow
                icon="location-outline"
                label="Destination"
                value={describeDestination(trip)}
                muted={!trip.destination}
              />
            </View>
            {isOwner ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Edit trip"
                onPress={() =>
                  navigation.navigate("EditTrip", { tripId: trip.id })
                }
                hitSlop={6}
                style={({ pressed }) => [
                  styles.editTripButton,
                  pressed && styles.editTripButtonPressed,
                ]}
              >
                <Ionicons name="create-outline" size={21} color={colors.link} />
              </Pressable>
            ) : null}
          </View>
          <TripInfoRow
            icon="calendar-outline"
            label="Dates"
            value={describeDates(trip)}
            muted={!trip.startDate}
          />
        </View>

        <View style={styles.sectionHeader}>
          <SectionLabel style={styles.flatLabel}>Votes</SectionLabel>
          {!isInvited ? (
            <TextLink title="+ New vote" onPress={() => setNewPollOpen(true)} />
          ) : null}
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {trip.polls.length === 0 ? (
          <Text style={styles.emptyText}>
            No votes yet. Start one to decide on dates, places to stay or
            anything else.
          </Text>
        ) : (
          <View style={styles.polls}>
            {openPolls.map(renderPoll)}
            {closedPolls.map(renderPoll)}
          </View>
        )}

        <View style={styles.sectionHeader}>
          <SectionLabel style={styles.flatLabel}>
            People · {trip.members.length}
          </SectionLabel>
          {!isInvited ? (
            <TextLink
              title="+ Invite friends"
              onPress={() =>
                navigation.navigate("InviteFriends", { tripId: trip.id })
              }
            />
          ) : null}
        </View>
        {memberError ? <Text style={styles.error}>{memberError}</Text> : null}
        <View style={styles.card}>
          {trip.members.map((member) => (
            <Pressable
              key={member.id}
              onPress={() => handleMemberPress(member)}
              style={styles.member}
              accessibilityRole="button"
            >
              <Avatar
                name={member.name}
                photoURL={member.photoURL}
                muted={member.role === "invited"}
              />

              <Text numberOfLines={1} style={styles.memberName}>
                {member.id === user.id ? `${member.name} (you)` : member.name}
              </Text>

              <Text
                style={[
                  styles.role,
                  member.role === "invited" && styles.invitedRole,
                ]}
              >
                {ROLE_LABELS[member.role]}
              </Text>
            </Pressable>
          ))}
        </View>
        {isOwner && !isInvited && (
          <View style={styles.tripManagement}>
            <Text style={styles.managementLabel}>TRIP MANAGEMENT</Text>

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !expensesSettled }}
              disabled={!expensesSettled}
              style={[
                styles.endTripButton,
                !expensesSettled && styles.disabledAction,
              ]}
              onPress={() => {
                setTripCloseError(null);
                setEndTripConfirmOpen(true);
              }}
            >
              <Text style={styles.endTripText}>End trip</Text>
            </Pressable>

            {tripCloseError ? (
              <Text style={styles.closeTripError}>{tripCloseError}</Text>
            ) : null}
            <Text
              style={[
                styles.managementDescription,
                !expensesSettled && styles.expenseBlockMessage,
              ]}
            >
              {expensesSettled
                ? "End this trip for all participants."
                : "Settle all trip expenses before ending this trip."}
            </Text>
          </View>
        )}
        {canLeave ? (
          <View style={styles.tripManagement}>
            {leaveError ? <Text style={styles.error}>{leaveError}</Text> : null}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: leaving || leaveBlocked }}
              disabled={leaving || leaveBlocked}
              onPress={handleLeave}
              style={[
                styles.endTripButton,
                (leaving || leaveBlocked) && styles.disabledAction,
              ]}
            >
              <Text style={styles.endTripText}>
                {leaving ? "Leaving…" : "Leave trip"}
              </Text>
            </Pressable>
            <Text
              style={[
                styles.managementDescription,
                leaveBlocked && styles.expenseBlockMessage,
              ]}
            >
              {unsettledExpenseCount === null
                ? "Checking your expense settlement status…"
                : unsettledExpenseCount > 0
                  ? "Settle all expenses assigned to you before leaving this trip."
                  : "You'll lose access to this trip and its group chat."}
            </Text>
          </View>
        ) : null}
      </ScrollView>

      {suggestPoll ? (
        <SuggestOptionSheet
          poll={suggestPoll}
          onClose={() => setSuggestPollId(null)}
          onSubmit={(value) =>
            addPollOption(trip.id, suggestPoll.id, value, user.id)
          }
        />
      ) : null}
      <ConfirmDialog
        visible={endTripConfirmOpen}
        title="End this trip?"
        message="Are you sure you want to end this trip for all participants?"
        confirmLabel="End trip"
        onCancel={() => setEndTripConfirmOpen(false)}
        onConfirm={handleConfirmEndTrip}
      />
      <MemberActionMenu
        member={selectedMember}
        userId={user.id}
        onClose={() => setSelectedMember(null)}
        onViewProfile={() => {
          const memberId = selectedMember?.id;
          setSelectedMember(null);
          if (memberId) {
            openProfile(memberId);
          }
        }}
        removeLabel={
          selectedMember?.role === "invited"
            ? "Cancel invitation"
            : "Remove from trip"
        }
        onRemove={handleRemoveMember}
      />
      <NewPollSheet
        visible={newPollOpen}
        onClose={() => setNewPollOpen(false)}
        onSubmit={(poll) => createCustomPoll(trip.id, user.id, poll)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  missing: {
    margin: 24,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  inviteBanner: {
    marginBottom: spacing.lg,
    padding: 16,
    gap: 12,
    borderRadius: 17,
    backgroundColor: "#D9EEE8",
  },
  inviteText: {
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 14,
    lineHeight: 20,
  },
  inviteActions: {
    flexDirection: "row",
    gap: 10,
  },
  acceptButton: {
    flex: 1,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  acceptButtonLabel: {
    color: colors.surface,
    fontFamily: fonts.semiBold,
    fontSize: 13,
  },
  declineButton: {
    flex: 1,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  declineButtonLabel: {
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  disabledAction: {
    opacity: 0.6,
  },
  hero: {
    alignItems: "center",
    marginBottom: spacing.lg,
  },
  name: {
    marginTop: spacing.md,
    textAlign: "center",
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 26,
    letterSpacing: -0.5,
  },
  description: {
    marginTop: spacing.sm,
    textAlign: "center",
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    padding: 16,
    gap: 14,
    borderRadius: 17,
    backgroundColor: colors.surface,
    shadowColor: "#173D33",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.045,
    shadowRadius: 8,
    elevation: 2,
  },
  destinationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  destinationInfo: {
    flex: 1,
  },
  editTripButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
    backgroundColor: "#D9EEE8",
  },
  editTripButtonPressed: {
    opacity: 0.6,
  },
  sectionHeader: {
    marginTop: spacing.xl,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  flatLabel: {
    marginBottom: 0,
  },
  polls: {
    gap: 12,
  },
  emptyText: {
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  error: {
    marginBottom: 10,
    color: colors.error,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  member: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  memberName: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 15,
  },
  role: {
    color: colors.link,
    fontFamily: fonts.semiBold,
    fontSize: 12,
  },
  invitedRole: {
    color: colors.textMuted,
  },
  tripManagement: {
    marginTop: spacing.xxl,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 12,
  },
  managementLabel: {
    color: colors.textMuted,
    fontFamily: fonts.semiBold,
    fontSize: 11,
    letterSpacing: 0.8,
  },
  endTripButton: {
    padding: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.error,
    borderRadius: 12,
  },
  endTripText: {
    color: colors.error,
    fontFamily: fonts.semiBold,
    fontSize: 14,
  },
  managementDescription: {
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  expenseBlockMessage: {
    color: colors.error,
  },
  closeTripError: {
    marginTop: 8,
    color: colors.error,
    fontFamily: fonts.medium,
    fontSize: 12,
  },
});
