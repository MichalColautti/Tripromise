import { StyleSheet, Text, View } from "react-native";

import Avatar from "../../components/Avatar";
import TripCover from "../../components/TripCover";
import TripInfoRow from "../../components/TripInfoRow";
import { colors, fonts, spacing } from "../../constants/theme";
import { formatDateRange } from "../../utils/dates";
import { cleanOptions } from "./tripDraft";

function destinationSummary(draft) {
  if (draft.destinationMode === "set") {
    return { value: draft.destination.trim(), muted: false };
  }
  if (draft.destinationMode === "vote") {
    return {
      value: `Group vote · ${cleanOptions(draft.destinationOptions).length} options`,
      muted: true,
    };
  }
  return { value: "Decide later", muted: true };
}

function datesSummary(draft) {
  if (draft.datesMode === "set") {
    return { value: formatDateRange(draft.dates.startDate, draft.dates.endDate), muted: false };
  }
  if (draft.datesMode === "vote") {
    return { value: `Group vote · ${draft.dateOptions.length} options`, muted: true };
  }
  return { value: "Decide later", muted: true };
}

export default function ReviewStep({ draft, invitedFriends }) {
  const destination = destinationSummary(draft);
  const dates = datesSummary(draft);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <TripCover cover={draft.cover} size={64} />
        <View style={styles.headerText}>
          <Text style={styles.name}>{draft.name.trim()}</Text>
          {draft.description.trim() ? (
            <Text style={styles.description}>{draft.description.trim()}</Text>
          ) : null}
        </View>
      </View>

      <View style={styles.rows}>
        <TripInfoRow icon="location-outline" label="Destination" {...destination} />
        <TripInfoRow icon="calendar-outline" label="Dates" {...dates} />
        <TripInfoRow
          icon="people-outline"
          label="Invites"
          value={
            invitedFriends.length
              ? `${invitedFriends.length} ${invitedFriends.length === 1 ? "friend" : "friends"} will get an invite`
              : "Just you for now"
          }
          muted={!invitedFriends.length}
        />
      </View>

      {invitedFriends.length ? (
        <View style={styles.avatars}>
          {invitedFriends.map((friend) => (
            <View key={friend.id} style={styles.person}>
              <Avatar name={friend.name} size={44} />
              <Text numberOfLines={1} style={styles.personName}>
                {friend.name.split(" ")[0]}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 18,
    borderRadius: 20,
    backgroundColor: colors.surface,
    shadowColor: "#173D33",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.045,
    shadowRadius: 8,
    elevation: 2,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  headerText: {
    flex: 1,
  },
  name: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 20,
    letterSpacing: -0.3,
  },
  description: {
    marginTop: 4,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  rows: {
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  avatars: {
    marginTop: spacing.lg,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
  },
  person: {
    width: 56,
    alignItems: "center",
  },
  personName: {
    marginTop: 4,
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 11,
  },
});
