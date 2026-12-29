import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import PrimaryButton from "../../components/PrimaryButton";
import ScreenHeader from "../../components/ScreenHeader";
import SectionLabel from "../../components/SectionLabel";
import TripSectionNav from "../../components/TripSectionNav";
import { colors, fonts, spacing } from "../../constants/theme";
import useAuth from "../../hooks/useAuth";
import { useTrip } from "../../hooks/useTrips";
import { getMockExpenses } from "../../data/mockExpenses";
import { getTripChatId } from "../../services/chatService";

const CURRENCY_SYMBOLS = {
  EUR: "€",
  GBP: "£",
  USD: "$",
  PLN: "zł",
};

function formatAmount(amount, currency) {
  const symbol = CURRENCY_SYMBOLS[currency];
  return symbol
    ? `${symbol}${amount.toFixed(2)}`
    : `${amount.toFixed(2)} ${currency}`;
}

function ExpenseRow({ expense }) {
  return (
    <View style={styles.expenseCard}>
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
          {expense.participantCount} {expense.participantCount === 1 ? "participant" : "participants"}
        </Text>
      </View>
    </View>
  );
}

export default function ExpensesScreen({ navigation, route }) {
  const { tripId } = route.params;
  const { user } = useAuth();
  const trip = useTrip(tripId);
  const [showAddHint, setShowAddHint] = useState(false);
  const expenses = useMemo(() => getMockExpenses(trip), [trip]);
  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);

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
                <Text style={styles.totalAmount}>{formatAmount(total, "EUR")}</Text>
              </View>
            </View>

            <View style={styles.listHeading}>
              <SectionLabel style={styles.flatLabel}>
                Expenses · {expenses.length}
              </SectionLabel>
            </View>
            <View style={styles.expenseList}>
              {expenses.map((expense) => (
                <ExpenseRow key={expense.id} expense={expense} />
              ))}
            </View>
          </ScrollView>

          <View style={styles.footer}>
            {showAddHint ? (
              <Text style={styles.addHint}>
                Adding expenses will be available in the next step.
              </Text>
            ) : null}
            <PrimaryButton
              title="＋  Add expense"
              onPress={() => setShowAddHint(true)}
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
  footer: {
    paddingHorizontal: 24,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    backgroundColor: colors.background,
  },
  addHint: {
    marginBottom: spacing.sm,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 12,
    textAlign: "center",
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
