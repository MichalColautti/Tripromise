import { ScrollView, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import PrimaryButton from "../../components/PrimaryButton";
import ScreenHeader from "../../components/ScreenHeader";
import SectionLabel from "../../components/SectionLabel";
import TripSectionNav from "../../components/TripSectionNav";
import { colors, fonts, spacing } from "../../constants/theme";
import useAuth from "../../hooks/useAuth";
import { useTrip } from "../../hooks/useTrips";
import useTripExpenses from "../../hooks/useTripExpenses";
import { getTripChatId } from "../../services/chatService";

const CURRENCY_SYMBOLS = {
  EUR: "€",
  GBP: "£",
  USD: "$",
  PLN: "zł",
};

function formatAmount(amount, currency) {
  const symbol = CURRENCY_SYMBOLS[currency];
  if (currency === "PLN") {
    return `${amount.toFixed(2)} ${symbol}`;
  }
  return symbol
    ? `${symbol}${amount.toFixed(2)}`
    : `${amount.toFixed(2)} ${currency}`;
}

function ExpenseRow({ expense, activeMemberIds, onPress }) {
  const participantIds = expense.participantIds ?? [];
  const activeParticipantIds = participantIds.filter((id) =>
    activeMemberIds.includes(id),
  );
  const participantCount = activeParticipantIds.length;
  const isClosed =
    participantIds.length > 0 &&
    activeParticipantIds.every((id) => expense.settlements?.[id] === "settled");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`View ${expense.name} expense details`}
      onPress={onPress}
      style={({ pressed }) => [styles.expenseCard, pressed && styles.expensePressed]}
    >
      <View style={styles.expenseIcon}>
        <Ionicons name={expense.icon} size={21} color={colors.link} />
      </View>
      <View style={styles.expenseMain}>
        <Text numberOfLines={1} style={styles.expenseName}>
          {expense.name}
        </Text>
        <Text numberOfLines={1} style={styles.paidBy}>
          Paid by {expense.paidBy}
        </Text>
      </View>
      <View style={styles.expenseAmountWrap}>
        <Text numberOfLines={1} style={styles.expenseAmount}>
          {formatAmount(expense.amount, expense.currency)}
        </Text>
        <Text style={styles.participantCount}>
          {participantCount} {participantCount === 1 ? "participant" : "participants"}
        </Text>
        {isClosed ? (
          <View
            accessibilityLabel="Expense closed: all participants settled"
            style={styles.closedBadge}
          >
            <Ionicons name="checkmark-circle" size={14} color={colors.link} />
            <Text style={styles.closedLabel}>Closed</Text>
          </View>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

export default function ExpensesScreen({ navigation, route }) {
  const { tripId } = route.params;
  const { user } = useAuth();
  const trip = useTrip(tripId);
  const expenses = useTripExpenses(trip);
  const activeMemberIds = (trip?.members ?? [])
    .filter((member) => member.role !== "invited")
    .map((member) => member.id);
  const totalsByCurrency = expenses.reduce((totals, expense) => {
    totals[expense.currency] = (totals[expense.currency] ?? 0) + expense.amount;
    return totals;
  }, {});
  const totalLabel = Object.entries(totalsByCurrency)
    .map(([currency, total]) => formatAmount(total, currency))
    .join(" · ");

  const openTripChat = () =>
    navigation.navigate("Main", {
      screen: "Chats",
      params: {
        openChatId: getTripChatId(tripId),
        returnToTripId: tripId,
      },
    });

  if (!trip) {
    return (
      <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
        <ScreenHeader title="Expenses" onBack={() => navigation.goBack()} />
        <Text style={styles.missing}>This trip is no longer available.</Text>
      </SafeAreaView>
    );
  }

  const isInvited = trip.members.find((member) => member.id === user.id)?.role === "invited";

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
      <ScreenHeader title="Expenses" onBack={() => navigation.goBack()} />
      <TripSectionNav
        activeSection="expenses"
        onSelectTrip={() => navigation.goBack()}
        onSelectExpenses={() => {}}
        onOpenChat={isInvited ? undefined : openTripChat}
        style={styles.navigation}
      />

      {isInvited ? (
        <View style={styles.invitedMessage}>
          <Text style={styles.invitedText}>
            Join the trip to view its expenses.
          </Text>
        </View>
      ) : (
        <>
          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.totalCard}>
              <View style={styles.totalIcon}>
                <Ionicons name="wallet-outline" size={22} color={colors.link} />
              </View>
              <View style={styles.totalCopy}>
                <Text style={styles.totalLabel}>Total expenses</Text>
                <Text style={styles.totalAmount}>{totalLabel || formatAmount(0, "EUR")}</Text>
              </View>
            </View>

            <View style={styles.listHeading}>
              <SectionLabel style={styles.flatLabel}>
                Expenses · {expenses.length}
              </SectionLabel>
            </View>
            {expenses.length === 0 ? (
              <View style={styles.emptyCard}>
                <View style={styles.emptyIcon}>
                  <Ionicons name="wallet-outline" size={22} color={colors.link} />
                </View>
                <Text style={styles.emptyTitle}>No expenses yet</Text>
                <Text style={styles.emptyDescription}>
                  Add the first expense to start tracking trip costs.
                </Text>
              </View>
            ) : (
              <View style={styles.expenseList}>
                {expenses.map((expense) => (
                  <ExpenseRow
                    key={expense.id}
                    expense={expense}
                    activeMemberIds={activeMemberIds}
                    onPress={() => navigation.navigate("ExpenseDetails", { tripId, expenseId: expense.id })}
                  />
                ))}
              </View>
            )}
          </ScrollView>

          <View style={styles.footer}>
            <PrimaryButton
              title="＋  Add expense"
              onPress={() => navigation.navigate("ExpenseForm", { tripId })}
            />
          </View>
        </>
      )}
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
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
  missing: {
    margin: 24,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  navigation: {
    marginHorizontal: 24,
    marginTop: spacing.md,
  },
  totalCard: {
    minHeight: 92,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: 18,
    backgroundColor: colors.surface,
    shadowColor: "#173D33",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.045,
    shadowRadius: 8,
    elevation: 2,
  },
  totalIcon: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    backgroundColor: "#D9EEE8",
  },
  totalCopy: {
    flex: 1,
  },
  totalLabel: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 14,
  },
  totalAmount: {
    marginTop: 1,
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 26,
    letterSpacing: -0.5,
  },
  listHeading: {
    marginTop: 28,
    marginBottom: 12,
  },
  flatLabel: {
    marginBottom: 0,
  },
  expenseList: {
    gap: 10,
  },
  emptyCard: {
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 28,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    backgroundColor: "#D9EEE8",
  },
  emptyTitle: {
    marginTop: 12,
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 15,
  },
  emptyDescription: {
    marginTop: 5,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    textAlign: "center",
  },
  expenseCard: {
    minHeight: 76,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 16,
    backgroundColor: colors.surface,
    shadowColor: "#173D33",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  expensePressed: {
    opacity: 0.72,
  },
  expenseIcon: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: "#D9EEE8",
  },
  expenseMain: {
    flex: 1,
    minWidth: 0,
  },
  expenseName: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 15,
  },
  paidBy: {
    marginTop: 3,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  expenseAmountWrap: {
    alignItems: "flex-end",
  },
  expenseAmount: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 15,
  },
  participantCount: {
    marginTop: 3,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  closedBadge: {
    marginTop: 5,
    paddingHorizontal: 7,
    paddingVertical: 3,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 9,
    backgroundColor: "#DDF2EA",
  },
  closedLabel: {
    color: colors.link,
    fontFamily: fonts.semiBold,
    fontSize: 11,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    backgroundColor: colors.background,
  },
  invitedMessage: {
    marginHorizontal: 24,
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  invitedText: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 14,
  },
});
