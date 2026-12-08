import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "../constants/theme";
import { getLeadingOption } from "../services/tripService";
import { formatDateRange } from "../utils/dates";
import TextLink from "./TextLink";

const POLL_ICONS = {
  destination: "location-outline",
  dates: "calendar-outline",
  custom: "list-outline",
};

export function getOptionLabel(poll, option) {
  return poll.type === "dates"
    ? formatDateRange(option.startDate, option.endDate)
    : option.label;
}

export default function PollCard({
  poll,
  userId,
  canClose,
  busy,
  onVote,
  onSuggest,
  onClose,
  readOnly = false,
}) {
  const closed = poll.status === "closed";
  const totalVoters = new Set(poll.options.flatMap((option) => option.voterIds))
    .size;
  const leader = getLeadingOption(poll);
  const maxVotes = Math.max(
    1,
    ...poll.options.map((option) => option.voterIds.length),
  );
  const hint = closed
    ? "Voting closed"
    : readOnly
      ? "Accept the invite to vote"
      : poll.allowMultiple
        ? "Pick every option that works for you"
        : "Pick one option";

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconWrap}>
          <Ionicons
            name={POLL_ICONS[poll.type]}
            size={18}
            color={colors.link}
          />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.question}>{poll.question}</Text>
          <Text style={styles.hint}>
            {hint} · {totalVoters} {totalVoters === 1 ? "vote" : "votes"}
          </Text>
        </View>
      </View>

      <View style={styles.options}>
        {poll.options.map((option) => {
          const voted = option.voterIds.includes(userId);
          const winner = closed && option.id === poll.winnerId;
          const share = option.voterIds.length / maxVotes;
          return (
            <Pressable
              key={option.id}
              accessibilityRole={poll.allowMultiple ? "checkbox" : "radio"}
              accessibilityState={{
                checked: voted,
                disabled: closed || busy || readOnly,
              }}
              disabled={closed || busy || readOnly}
              onPress={() => onVote(option.id)}
              style={[
                styles.option,
                voted && styles.votedOption,
                winner && styles.winnerOption,
              ]}
            >
              <View
                style={[
                  styles.bar,
                  { width: `${Math.round(share * 100)}%` },
                  winner && styles.winnerBar,
                ]}
              />
              <Ionicons
                name={
                  winner
                    ? "trophy"
                    : voted
                      ? poll.allowMultiple
                        ? "checkbox"
                        : "radio-button-on"
                      : poll.allowMultiple
                        ? "square-outline"
                        : "radio-button-off"
                }
                size={20}
                color={voted || winner ? colors.primary : colors.textMuted}
              />
              <Text numberOfLines={1} style={styles.optionLabel}>
                {getOptionLabel(poll, option)}
              </Text>
              <Text style={styles.count}>{option.voterIds.length}</Text>
            </Pressable>
          );
        })}
      </View>

      {!closed && !readOnly ? (
        <View style={styles.actions}>
          <TextLink title="+ Suggest option" onPress={onSuggest} />
          {canClose ? (
            <TextLink
              title="Close vote"
              onPress={leader?.voterIds.length ? onClose : undefined}
              textStyle={[
                styles.closeText,
                !leader?.voterIds.length && styles.disabledText,
              ]}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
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
    gap: 12,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#D9EEE8",
  },
  headerText: {
    flex: 1,
  },
  question: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 15,
  },
  hint: {
    marginTop: 2,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  options: {
    marginTop: 14,
    gap: 8,
  },
  option: {
    height: 46,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    overflow: "hidden",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  votedOption: {
    borderColor: colors.primary,
  },
  winnerOption: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  bar: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "#EEF6F3",
  },
  winnerBar: {
    backgroundColor: "#D9EEE8",
  },
  optionLabel: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 14,
  },
  count: {
    color: colors.textMuted,
    fontFamily: fonts.semiBold,
    fontSize: 13,
  },
  actions: {
    marginTop: 14,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  closeText: {
    color: colors.textMuted,
  },
  disabledText: {
    opacity: 0.4,
  },
});
