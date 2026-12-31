import { useState } from "react";
import { ScrollView, StyleSheet, Text, View, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Avatar from "../components/Avatar";
import PollCard from "../components/PollCard";
import ScreenHeader from "../components/ScreenHeader";
import SectionLabel from "../components/SectionLabel";
import { describeDates, describeDestination } from "../components/TripCard";
import TripCover from "../components/TripCover";
import TripInfoRow from "../components/TripInfoRow";
import { colors, fonts, spacing } from "../constants/theme";
import useAuth from "../hooks/useAuth";
import { useTrip } from "../hooks/useTrips";
import MemberActionMenu from "../components/MemberActionMenu";

const ROLE_LABELS = {
  owner: "Organizer",
  member: "Joined",
  invited: "Invited",
};

export default function PastTripDetailsScreen({ navigation, route }) {
  const { tripId } = route.params;
  const { user } = useAuth();
  const trip = useTrip(tripId);

  const [selectedMember, setSelectedMember] = useState(null);

  if (!trip) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScreenHeader title="Trip" onBack={() => navigation.goBack()} />
        <Text style={styles.missing}>This trip is no longer available.</Text>
      </SafeAreaView>
    );
  }

  const activeMembers = trip.members.filter((member) =>
    trip.activeMemberIds?.includes(member.id),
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

        <View style={styles.card}>
          <TripInfoRow
            icon="location-outline"
            label="Destination"
            value={describeDestination(trip)}
            muted={!trip.destination}
          />
          <TripInfoRow
            icon="calendar-outline"
            label="Dates"
            value={describeDates(trip)}
            muted={!trip.startDate}
          />
        </View>

        <View style={styles.sectionHeader}>
          <SectionLabel style={styles.flatLabel}>Votes</SectionLabel>
        </View>
        {trip.polls.length === 0 ? (
          <Text style={styles.emptyText}>
            No votes were created for this trip.
          </Text>
        ) : (
          <View style={styles.polls}>
            {trip.polls.map((poll) => (
              <PollCard
                key={poll.id}
                poll={poll}
                userId={user.id}
                canClose={false}
              />
            ))}
          </View>
        )}

        <View style={styles.sectionHeader}>
          <SectionLabel style={styles.flatLabel}>
            People · {activeMembers.length}
          </SectionLabel>
        </View>
        <View style={styles.card}>
          {activeMembers.map((member) => (
            <Pressable
              key={member.id}
              onPress={() => setSelectedMember(member)}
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
      </ScrollView>
      <MemberActionMenu
        member={selectedMember}
        userId={user.id}
        onClose={() => setSelectedMember(null)}
        onViewProfile={() => {
          const member = selectedMember;
          setSelectedMember(null);

          navigation.navigate("UserProfile", {
            userId: member.id,
            showBackButton: true,
          });
        }}
        onAddReview={() => {
          const member = selectedMember;
          setSelectedMember(null);

          navigation.navigate("AddReview", {
            userId: user.id,
            tripId: trip.id,
            tripName: trip.name,
            tripDestination: trip.destination,
            memberId: member.id,
            memberName: member.name,
          });
        }}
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
});
