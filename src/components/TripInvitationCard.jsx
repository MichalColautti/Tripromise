import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "../constants/theme";
import { describeDates, describeDestination } from "./TripCard";
import TripCover from "./TripCover";

export default function TripInvitationCard({
  trip,
  onOpen,
  onAccept,
  onDecline,
  isBusy,
}) {
  const owner = trip.members.find((member) => member.id === trip.ownerId);
  const openPolls = trip.polls.filter((poll) => poll.status === "open").length;

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open trip ${trip.name}`}
        onPress={() => onOpen(trip)}
        style={({ pressed }) => [styles.top, pressed && styles.pressed]}
      >
        <TripCover cover={trip.cover} size={56} />
        <View style={styles.content}>
          <Text numberOfLines={1} style={styles.name}>
            {trip.name}
          </Text>
          <Text numberOfLines={1} style={styles.owner}>
            {owner?.name ?? "Someone"} invited you
          </Text>
          <Text numberOfLines={1} style={styles.detail}>
            {describeDestination(trip)}
          </Text>
          <Text numberOfLines={1} style={styles.detail}>
            {describeDates(trip)}
          </Text>
          {openPolls ? (
            <Text style={styles.polls}>
              {openPolls} open {openPolls === 1 ? "vote" : "votes"}
            </Text>
          ) : null}
        </View>
      </Pressable>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          disabled={isBusy}
          onPress={() => onAccept(trip)}
          style={[styles.acceptButton, isBusy && styles.disabled]}
        >
          <Text style={styles.acceptLabel}>Accept</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={isBusy}
          onPress={() => onDecline(trip)}
          style={[styles.declineButton, isBusy && styles.disabled]}
        >
          <Text style={styles.declineLabel}>Decline</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: colors.surface,
    shadowColor: "#173D33",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.045,
    shadowRadius: 8,
    elevation: 2,
  },
  top: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  pressed: {
    opacity: 0.8,
  },
  content: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 16,
  },
  owner: {
    marginTop: 2,
    color: colors.link,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  detail: {
    marginTop: 2,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  polls: {
    marginTop: 6,
    color: colors.link,
    fontFamily: fonts.medium,
    fontSize: 12,
  },
  actions: {
    marginTop: 12,
    flexDirection: "row",
    gap: 12,
  },
  acceptButton: {
    flex: 1,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  acceptLabel: {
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
  declineLabel: {
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  disabled: {
    opacity: 0.5,
  },
});
