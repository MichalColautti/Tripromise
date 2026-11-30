import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "../constants/theme";
import { formatDateRange } from "../utils/dates";
import TripCover from "./TripCover";

export function describeDestination(trip) {
  if (trip.destination) {
    return trip.destination;
  }
  return trip.polls.some((poll) => poll.type === "destination" && poll.status === "open")
    ? "Destination: voting"
    : "Destination: not set";
}

export function describeDates(trip) {
  if (trip.startDate) {
    return formatDateRange(trip.startDate, trip.endDate);
  }
  return trip.polls.some((poll) => poll.type === "dates" && poll.status === "open")
    ? "Dates: voting"
    : "Dates: not set";
}

export default function TripCard({ trip, onPress }) {
  const joined = trip.members.filter((member) => member.role !== "invited").length;
  const openPolls = trip.polls.filter((poll) => poll.status === "open").length;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <TripCover cover={trip.cover} size={56} />
      <View style={styles.content}>
        <Text numberOfLines={1} style={styles.name}>
          {trip.name}
        </Text>
        <Text numberOfLines={1} style={styles.detail}>
          {describeDestination(trip)}
        </Text>
        <Text numberOfLines={1} style={styles.detail}>
          {describeDates(trip)}
        </Text>
        <View style={styles.meta}>
          <View style={styles.metaItem}>
            <Ionicons name="people-outline" size={14} color={colors.textMuted} />
            <Text style={styles.metaText}>{joined}</Text>
          </View>
          {openPolls ? (
            <View style={styles.pollBadge}>
              <Ionicons name="stats-chart" size={12} color={colors.link} />
              <Text style={styles.pollText}>
                {openPolls} open {openPolls === 1 ? "vote" : "votes"}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: 17,
    backgroundColor: colors.surface,
    shadowColor: "#173D33",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.045,
    shadowRadius: 8,
    elevation: 2,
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
  detail: {
    marginTop: 2,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  meta: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 12,
  },
  pollBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 999,
    backgroundColor: "#D9EEE8",
  },
  pollText: {
    color: colors.link,
    fontFamily: fonts.semiBold,
    fontSize: 11,
  },
});
