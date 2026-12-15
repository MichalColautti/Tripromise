import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { colors, fonts } from "../../constants/theme";
import { getOptionLabel } from "../../components/PollCard";

const POLL_ICONS = {
  destination: "location-outline",
  dates: "calendar-outline",
  custom: "list-outline",
};

export default function EditablePollCard({
  poll,
  expanded,
  error,
  onToggle,
  onChangeOption,
  onDeleteOption,
  onDeletePoll,
  onEditDateOption,
  onReopen,
}) {
  const closed = poll.status === "closed";
  const totalVotes = new Set(
    poll.options.flatMap((option) => option.voterIds ?? []),
  ).size;
  const subtitle = closed
    ? "Voting closed"
    : poll.allowMultiple
      ? "Pick every option"
      : "Pick one option";

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          onPress={onToggle}
          style={styles.headerMain}
        >
          <View style={styles.iconWrap}>
            <Ionicons
              name={POLL_ICONS[poll.type] ?? POLL_ICONS.custom}
              size={18}
              color={colors.link}
            />
          </View>
          <View style={styles.headerText}>
            <Text numberOfLines={1} style={styles.question}>
              {poll.question}
            </Text>
            <Text style={styles.subtitle}>
              {subtitle} · {totalVotes} {totalVotes === 1 ? "vote" : "votes"}
            </Text>
          </View>
          <View style={[styles.status, closed && styles.closedStatus]}>
            <Text style={[styles.statusText, closed && styles.closedStatusText]}>
              {closed ? "Closed" : "Open"}
            </Text>
          </View>
          <Ionicons
            name={expanded ? "chevron-up" : "chevron-down"}
            size={20}
            color={colors.text}
          />
        </Pressable>
        {poll.type === "custom" ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Delete vote: ${poll.question}`}
            hitSlop={8}
            onPress={onDeletePoll}
            style={styles.deletePollButton}
          >
            <Ionicons name="trash-outline" size={19} color={colors.error} />
          </Pressable>
        ) : null}
      </View>

      {expanded ? (
        <View style={styles.body}>
          {poll.options.map((option, index) => {
            const label = getOptionLabel(poll, option);
            const winner = closed && option.id === poll.winnerId;
            const deletable = !closed && poll.options.length > 2;

            return (
              <View
                key={option.id}
                style={[styles.optionRow, winner && styles.winnerOption]}
              >
                {winner ? (
                  <Ionicons name="trophy" size={17} color={colors.primary} />
                ) : (
                  <View style={styles.optionMarker} />
                )}

                {closed ? (
                  <Text numberOfLines={1} style={styles.closedOption}>
                    {label}
                  </Text>
                ) : poll.type === "dates" ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Edit date option ${index + 1}`}
                    onPress={() => onEditDateOption(option)}
                    style={styles.dateOptionButton}
                  >
                    <Text numberOfLines={1} style={styles.dateOptionLabel}>
                      {label}
                    </Text>
                    <Ionicons
                      name="pencil-outline"
                      size={16}
                      color={colors.link}
                    />
                  </Pressable>
                ) : (
                  <TextInput
                    accessibilityLabel={`Option ${index + 1}`}
                    value={option.label}
                    onChangeText={(value) => onChangeOption(option.id, value)}
                    maxLength={60}
                    placeholder={`Option ${index + 1}`}
                    placeholderTextColor={colors.textMuted}
                    style={styles.optionInput}
                  />
                )}

                <Text style={styles.voteCount}>
                  {(option.voterIds ?? []).length}
                </Text>

                {deletable ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Delete option ${index + 1}`}
                    hitSlop={8}
                    onPress={() => onDeleteOption(option.id)}
                    style={styles.deleteButton}
                  >
                    <Ionicons name="trash-outline" size={20} color={colors.error} />
                  </Pressable>
                ) : null}
              </View>
            );
          })}

          {error ? <Text style={styles.error}>{error}</Text> : null}

          {closed ? (
            <Pressable
              accessibilityRole="button"
              onPress={onReopen}
              style={styles.reopenButton}
            >
              <Ionicons name="refresh-outline" size={19} color={colors.primary} />
              <Text style={styles.reopenLabel}>Reopen vote</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 14,
    borderRadius: 17,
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
    gap: 8,
  },
  headerMain: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconWrap: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: "#D9EEE8",
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  question: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 14,
  },
  subtitle: {
    marginTop: 2,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  status: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "#D9EEE8",
  },
  statusText: {
    color: colors.primary,
    fontFamily: fonts.semiBold,
    fontSize: 12,
  },
  closedStatus: {
    backgroundColor: "#E8EBE9",
  },
  closedStatusText: {
    color: colors.textMuted,
  },
  body: {
    marginTop: 14,
    gap: 8,
  },
  optionRow: {
    minHeight: 46,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  winnerOption: {
    borderColor: "#A4DEC9",
    backgroundColor: "#E4F4EF",
  },
  optionMarker: {
    width: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: colors.textMuted,
  },
  optionInput: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 9,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  dateOptionButton: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingVertical: 11,
  },
  dateOptionLabel: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  closedOption: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  voteCount: {
    minWidth: 14,
    textAlign: "right",
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  deleteButton: {
    width: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  deletePollButton: {
    width: 30,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  error: {
    color: colors.error,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  reopenButton: {
    alignSelf: "flex-end",
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 7,
    paddingVertical: 5,
    paddingHorizontal: 4,
  },
  reopenLabel: {
    color: colors.primary,
    fontFamily: fonts.semiBold,
    fontSize: 13,
  },
});
