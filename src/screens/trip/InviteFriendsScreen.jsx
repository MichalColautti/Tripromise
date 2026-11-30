import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import FriendPicker from "../../components/FriendPicker";
import PrimaryButton from "../../components/PrimaryButton";
import ScreenHeader from "../../components/ScreenHeader";
import { colors, fonts, spacing } from "../../constants/theme";
import useFriends from "../../hooks/useFriends";
import { useTrip } from "../../hooks/useTrips";
import { inviteFriends } from "../../services/tripService";

export default function InviteFriendsScreen({ navigation, route }) {
  const { tripId } = route.params;
  const trip = useTrip(tripId);
  const friendsState = useFriends();
  const [selectedIds, setSelectedIds] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const memberIds = trip?.members.map((member) => member.id) ?? [];

  const toggle = (friendId) => {
    setSelectedIds((current) =>
      current.includes(friendId)
        ? current.filter((id) => id !== friendId)
        : [...current, friendId],
    );
  };

  const send = async () => {
    setSaving(true);
    setError(null);
    try {
      await inviteFriends(
        tripId,
        friendsState.friends.filter((friend) => selectedIds.includes(friend.id)),
      );
      navigation.goBack();
    } catch {
      setError("We couldn't send the invites. Please try again.");
      setSaving(false);
    }
  };

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
      <ScreenHeader title="Invite friends" onBack={() => navigation.goBack()} backIcon="close" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.subtitle}>
          {trip ? `They'll get an invite to ${trip.name}.` : ""}
        </Text>
        <FriendPicker
          friends={friendsState.friends}
          loading={friendsState.loading}
          error={friendsState.error}
          selectedIds={selectedIds}
          lockedIds={memberIds}
          onToggle={toggle}
          emptyText="Add friends in Chats first, then invite them to your trip."
        />
      </ScrollView>
      <View style={styles.footer}>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <PrimaryButton
          title={
            selectedIds.length
              ? `Send ${selectedIds.length} ${selectedIds.length === 1 ? "invite" : "invites"}`
              : "Select friends"
          }
          onPress={send}
          disabled={!selectedIds.length}
          loading={saving}
        />
      </View>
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
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  subtitle: {
    marginBottom: spacing.md,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  error: {
    marginBottom: spacing.sm,
    color: colors.error,
    fontFamily: fonts.regular,
    fontSize: 13,
    textAlign: "center",
  },
});
