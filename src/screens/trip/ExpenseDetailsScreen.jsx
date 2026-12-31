import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import Avatar from "../../components/Avatar";
import ConfirmDialog from "../../components/ConfirmDialog";
import ScreenHeader from "../../components/ScreenHeader";
import SectionLabel from "../../components/SectionLabel";
import { colors, fonts, spacing } from "../../constants/theme";
import useAuth from "../../hooks/useAuth";
import useTripExpenses from "../../hooks/useTripExpenses";
import { useTrip } from "../../hooks/useTrips";
import { deleteExpense, saveExpense } from "../../data/expensesStore";

const CURRENCY_SYMBOLS = {
  EUR: "€",
  USD: "$",
  GBP: "£",
  PLN: "zł",
};

function formatAmount(amount, currency) {
  const formattedAmount = amount.toFixed(2);
  if (currency === "PLN") {
    return `${formattedAmount} ${CURRENCY_SYMBOLS.PLN}`;
  }
  return `${CURRENCY_SYMBOLS[currency] ?? `${currency} `}${formattedAmount}`;
}

function getParticipantAmountCents(expense, participantIndex) {
  if (expense.splitMethod === "custom") {
    return (
      expense.customAmounts?.[expense.participantIds[participantIndex]] ?? 0
    );
  }

  const totalCents = Math.round(expense.amount * 100);
  const participantCount = expense.participantIds.length;
  if (participantCount === 0) {
    return 0;
  }

  const baseCents = Math.floor(totalCents / participantCount);
  const remainingCents = totalCents % participantCount;
  return baseCents + (participantIndex < remainingCents ? 1 : 0);
}

function DetailLine({ icon, label, value }) {
  return (
    <View style={styles.detailLine}>
      <Ionicons name={icon} size={19} color={colors.textMuted} />
      <Text style={styles.detailLabel}>{label}</Text>
      <Text numberOfLines={2} style={styles.detailValue}>
        {value}
      </Text>
    </View>
  );
}

function SettlementButton({ status, disabled, memberName, onPress }) {
  const settled = status === "settled";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${memberName}: ${settled ? "Settled" : "Unsettled"}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.statusButton,
        settled ? styles.settledButton : styles.unsettledButton,
        disabled && styles.statusButtonDisabled,
      ]}
    >
      <Ionicons
        name={settled ? "checkbox" : "square-outline"}
        size={18}
        color={settled ? colors.link : colors.textMuted}
      />
      <Text style={[styles.statusLabel, settled && styles.settledLabel]}>
        {settled ? "Settled" : "Unsettled"}
      </Text>
    </Pressable>
  );
}

export default function ExpenseDetailsScreen({ navigation, route }) {
  const { tripId, expenseId } = route.params;
  const { user } = useAuth();
  const trip = useTrip(tripId);
  const expenses = useTripExpenses(trip);
  const expense = expenses.find((item) => item.id === expenseId);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const canManageExpense =
    expense?.createdBy === user?.id || trip?.ownerId === user?.id;

  const confirmDeletion = () => {
    setDeleteError("");
    try {
      const deleted = deleteExpense(tripId, expenseId);
      if (!deleted) {
        throw new Error("Expense no longer exists.");
      }
      setConfirmDeleteOpen(false);
      navigation.goBack();
    } catch {
      setConfirmDeleteOpen(false);
      setDeleteError("Could not delete this expense. Please try again.");
    }
  };

  if (!trip || !expense) {
    return (
      <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
        <ScreenHeader
          title="Expense details"
          onBack={() => navigation.goBack()}
        />
        <Text style={styles.missing}>This expense is no longer available.</Text>
      </SafeAreaView>
    );
  }

  const canChangeStatus = canManageExpense;
  const participants = expense.participantIds
    .map((memberId) =>
      trip.members.find(
        (member) => member.id === memberId && member.role !== "invited",
      ),
    )
    .filter(Boolean);
  const paidByName =
    trip.members.find((member) => member.id === expense.paidById)?.name ??
    expense.paidBy ??
    "Traveler";

  const toggleSettlement = (participantId) => {
    const currentStatus = expense.settlements?.[participantId] ?? "unsettled";
    saveExpense(tripId, {
      ...expense,
      settlements: {
        ...expense.settlements,
        [participantId]: currentStatus === "settled" ? "unsettled" : "settled",
      },
    });
  };

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
      <ScreenHeader
        title="Expense details"
        onBack={() => navigation.goBack()}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.summaryCard}>
          <View style={styles.summaryTop}>
            <View style={styles.expenseIcon}>
              <Ionicons
                name={expense.icon ?? "receipt-outline"}
                size={22}
                color={colors.link}
              />
            </View>
            <Text numberOfLines={2} style={styles.expenseName}>
              {expense.name}
            </Text>
            <Text style={styles.expenseAmount}>
              {formatAmount(expense.amount, expense.currency)}
            </Text>
          </View>
          <View style={styles.separator} />
          <View style={styles.detailLine}>
            <Ionicons
              name="person-outline"
              size={19}
              color={colors.textMuted}
            />
            <Text style={styles.detailLabel}>Paid by</Text>
            <View style={styles.paidByInfo}>
              <Avatar
                name={paidByName}
                photoURL={
                  trip.members.find((member) => member.id === expense.paidById)
                    ?.photoURL
                }
                size={30}
              />
              <Text numberOfLines={1} style={styles.detailValue}>
                {paidByName}
              </Text>
            </View>
          </View>
          <DetailLine
            icon="people-outline"
            label="Participants"
            value={String(participants.length)}
          />
          <DetailLine
            icon="options-outline"
            label="Split method"
            value={
              expense.splitMethod === "custom" ? "Custom amounts" : "Equally"
            }
          />
        </View>

        <View style={styles.settlementHeading}>
          <SectionLabel style={styles.flatLabel}>Settlement</SectionLabel>
          <Text style={styles.participantTotal}>
            {participants.length} people
          </Text>
        </View>
        <View style={styles.settlementCard}>
          {participants.map((member) => {
            const status = expense.settlements?.[member.id] ?? "unsettled";
            const originalIndex = expense.participantIds.indexOf(member.id);
            const amountCents = getParticipantAmountCents(
              expense,
              originalIndex,
            );
            return (
              <View key={member.id} style={styles.settlementRow}>
                <Avatar
                  name={member.name}
                  photoURL={member.photoURL}
                  size={40}
                />
                <View style={styles.memberInfo}>
                  <Text numberOfLines={1} style={styles.memberName}>
                    {member.name}
                    {member.id === user.id ? " (you)" : ""}
                  </Text>
                  <Text style={styles.memberAmount}>
                    {formatAmount(amountCents / 100, expense.currency)}
                  </Text>
                </View>
                <SettlementButton
                  status={status}
                  disabled={!canChangeStatus}
                  memberName={member.name}
                  onPress={() => toggleSettlement(member.id)}
                />
              </View>
            );
          })}
        </View>
        {!canChangeStatus ? (
          <Text style={styles.permissionHint}>
            Only the expense creator or trip organizer can update settlement
            status.
          </Text>
        ) : null}
      </ScrollView>
      {canManageExpense ? (
        <View style={styles.footer}>
          {deleteError ? (
            <Text style={styles.deleteError}>{deleteError}</Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              navigation.navigate("ExpenseForm", { tripId, expenseId })
            }
            style={({ pressed }) => [
              styles.editButton,
              pressed && styles.editButtonPressed,
            ]}
          >
            <Ionicons name="create-outline" size={19} color={colors.link} />
            <Text style={styles.editLabel}>Edit expense</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => setConfirmDeleteOpen(true)}
            style={({ pressed }) => [
              styles.deleteButton,
              pressed && styles.editButtonPressed,
            ]}
          >
            <Ionicons name="trash-outline" size={19} color={colors.error} />
            <Text style={styles.deleteLabel}>Delete expense</Text>
          </Pressable>
        </View>
      ) : null}
      <ConfirmDialog
        visible={confirmDeleteOpen}
        title="Delete expense?"
        message={`Delete “${expense.name}”? This will also remove its settlement statuses.`}
        confirmLabel="Delete expense"
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={confirmDeletion}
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
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  missing: {
    margin: 24,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  summaryCard: {
    padding: 16,
    gap: 14,
    borderRadius: 18,
    backgroundColor: colors.surface,
    shadowColor: "#173D33",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.045,
    shadowRadius: 8,
    elevation: 2,
  },
  summaryTop: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  expenseIcon: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: "#D9EEE8",
  },
  expenseName: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 17,
  },
  expenseAmount: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 17,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  detailLine: {
    minHeight: 27,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  detailLabel: {
    flex: 1,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  detailValue: {
    maxWidth: "55%",
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 13,
    textAlign: "right",
  },
  settlementHeading: {
    marginTop: spacing.xl,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  flatLabel: {
    marginBottom: 0,
  },
  participantTotal: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 12,
  },
  settlementCard: {
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: colors.surface,
    shadowColor: "#173D33",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  settlementRow: {
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  memberInfo: {
    flex: 1,
    minWidth: 0,
  },
  memberName: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 14,
  },
  memberAmount: {
    marginTop: 2,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  statusButton: {
    minHeight: 34,
    paddingHorizontal: 9,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    borderRadius: 10,
  },
  settledButton: {
    backgroundColor: "#DDF2EA",
  },
  unsettledButton: {
    backgroundColor: "#F0F2F1",
  },
  statusButtonDisabled: {
    opacity: 0.72,
  },
  statusLabel: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 12,
  },
  settledLabel: {
    color: colors.link,
  },
  permissionHint: {
    marginTop: 10,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 18,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
    backgroundColor: colors.background,
  },
  editButton: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 13,
    backgroundColor: "#DDF2EA",
  },
  editButtonPressed: {
    opacity: 0.7,
  },
  editLabel: {
    color: colors.link,
    fontFamily: fonts.semiBold,
    fontSize: 14,
  },
  deleteButton: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#E7B8B1",
    borderRadius: 13,
    backgroundColor: colors.surface,
  },
  deleteLabel: {
    color: colors.error,
    fontFamily: fonts.semiBold,
    fontSize: 14,
  },
  deleteError: {
    color: colors.error,
    fontFamily: fonts.medium,
    fontSize: 12,
  },
  paidByInfo: {
    maxWidth: "55%",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
});
