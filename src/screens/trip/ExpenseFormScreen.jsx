import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import Avatar from "../../components/Avatar";
import PrimaryButton from "../../components/PrimaryButton";
import ScreenHeader from "../../components/ScreenHeader";
import { colors, fonts, spacing } from "../../constants/theme";
import useAuth from "../../hooks/useAuth";
import useTripExpenses from "../../hooks/useTripExpenses";
import { useTrip } from "../../hooks/useTrips";
import { saveExpense } from "../../data/expensesStore";

const CURRENCIES = ["EUR", "USD", "GBP", "PLN"];
const CURRENCY_SYMBOLS = {
  EUR: "€",
  USD: "$",
  GBP: "£",
  PLN: "zł",
};

function formatAmount(amount, currency) {
  const formattedAmount = amount.toFixed(2);
  return currency === "PLN"
    ? `${formattedAmount} zł`
    : `${CURRENCY_SYMBOLS[currency] ?? ""}${formattedAmount}`;
}

function normalizeMoneyInput(value) {
  const normalized = value.replace(",", ".").replace(/[^\d.]/g, "");
  const decimalIndex = normalized.indexOf(".");
  const hasDecimal = decimalIndex >= 0;
  const wholePart = (hasDecimal ? normalized.slice(0, decimalIndex) : normalized)
    .replace(/\./g, "")
    .slice(0, 9);
  const decimalPart = hasDecimal
    ? normalized.slice(decimalIndex + 1).replace(/\./g, "").slice(0, 2)
    : "";
  const safeWholePart = wholePart || (hasDecimal ? "0" : "");

  return hasDecimal ? `${safeWholePart}.${decimalPart}` : safeWholePart;
}

function parseMoneyCents(value) {
  const normalized = value.trim();
  if (!/^\d+(?:\.\d{0,2})?$/.test(normalized)) {
    return null;
  }

  const [whole, fraction = ""] = normalized.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

function formatCents(cents) {
  if (!Number.isInteger(cents)) {
    return "";
  }
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
}

function splitCentsEqually(totalCents, participantIds) {
  if (totalCents === null || participantIds.length === 0) {
    return {};
  }

  const base = Math.floor(totalCents / participantIds.length);
  const extraCents = totalCents % participantIds.length;
  return Object.fromEntries(
    participantIds.map((id, index) => [id, formatCents(base + (index < extraCents ? 1 : 0))]),
  );
}

function LabeledInput({ label, error, style, inputStyle, ...inputProps }) {
  return (
    <View style={[styles.inputGroup, style]}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        {...inputProps}
        placeholderTextColor={colors.textMuted}
        style={[styles.textInput, error && styles.inputError, inputStyle]}
      />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

function DropdownButton({ label, value, expanded, onPress, error }) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={onPress}
        style={[styles.dropdownButton, error && styles.inputError]}
      >
        <Text numberOfLines={1} style={styles.dropdownValue}>
          {value}
        </Text>
        <Ionicons
          name={expanded ? "chevron-up" : "chevron-down"}
          size={18}
          color={colors.text}
        />
      </Pressable>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

export default function ExpenseFormScreen({ navigation, route }) {
  const { tripId, expenseId } = route.params;
  const { user } = useAuth();
  const trip = useTrip(tripId);
  const expenses = useTripExpenses(trip);
  const expense = expenseId
    ? expenses.find((item) => item.id === expenseId)
    : null;
  const isEditing = Boolean(expenseId);
  const members = (trip?.members ?? []).filter(
    (member) => member.role !== "invited",
  );
  const isActiveMember = members.some((member) => member.id === user?.id);
  const canManageExpense =
    expense?.createdBy === user?.id || trip?.ownerId === user?.id;
  const initialParticipants = expense
    ? expense.participantIds.filter((id) =>
        members.some((member) => member.id === id),
      )
    : members.some((member) => member.id === user?.id)
      ? [user.id]
      : [];
  const initialAmount = expense ? expense.amount.toFixed(2) : "";
  const initialCents = parseMoneyCents(initialAmount);
  const [name, setName] = useState(expense?.name ?? "");
  const [amount, setAmount] = useState(initialAmount);
  const [currency, setCurrency] = useState(expense?.currency ?? "EUR");
  const [paidById, setPaidById] = useState(expense?.paidById ?? user?.id ?? "");
  const [participantIds, setParticipantIds] = useState(initialParticipants);
  const [splitMethod, setSplitMethod] = useState(expense?.splitMethod ?? "equally");
  const [customAmounts, setCustomAmounts] = useState(() => {
    if (expense?.splitMethod === "custom") {
      return Object.fromEntries(
        initialParticipants.map((id) => [
          id,
          formatCents(expense.customAmounts?.[id] ?? 0),
        ]),
      );
    }
    return splitCentsEqually(initialCents, initialParticipants);
  });
  const [openDropdown, setOpenDropdown] = useState(null);
  const [errors, setErrors] = useState({});
  const [saveNotice, setSaveNotice] = useState("");
  const [saving, setSaving] = useState(false);

  const parsedAmount = parseMoneyCents(amount);
  const customTotal = participantIds.reduce((sum, id) => {
    const cents = parseMoneyCents(customAmounts[id] ?? "");
    return cents === null ? sum : sum + cents;
  }, 0);
  const isCustomBalanced =
    parsedAmount !== null && customTotal === parsedAmount && participantIds.length > 0;
  const paidByName = members.find((member) => member.id === paidById)?.name ?? "Select a person";
  const participantsLabel =
    participantIds.length === 1
      ? "1 participant selected"
      : `${participantIds.length} participants selected`;

  const toggleDropdown = (dropdown) => {
    setOpenDropdown((current) => (current === dropdown ? null : dropdown));
  };

  const updateParticipantSelection = (memberId) => {
    const nextIds = participantIds.includes(memberId)
      ? participantIds.filter((id) => id !== memberId)
      : [...participantIds, memberId];

    setParticipantIds(nextIds);
    if (splitMethod === "custom") {
      setCustomAmounts((current) => {
        const nextAmounts = {};
        nextIds.forEach((id) => {
          nextAmounts[id] = current[id] ?? "0.00";
        });
        return nextAmounts;
      });
    }
    setErrors((current) => ({ ...current, participants: undefined, customAmounts: undefined }));
    setSaveNotice("");
  };

  const selectSplitMethod = (method) => {
    if (method === splitMethod) {
      return;
    }
    setSplitMethod(method);
    if (method === "custom") {
      setCustomAmounts(splitCentsEqually(parsedAmount, participantIds));
    }
    setErrors((current) => ({ ...current, customAmounts: undefined }));
    setSaveNotice("");
  };

  const updateAmount = (value) => {
    const nextAmount = normalizeMoneyInput(value);
    setAmount(nextAmount);
    if (splitMethod === "equally") {
      setCustomAmounts(splitCentsEqually(parseMoneyCents(nextAmount), participantIds));
    }
    setErrors((current) => ({ ...current, amount: undefined, customAmounts: undefined }));
    setSaveNotice("");
  };

  const validate = () => {
    const nextErrors = {};
    const amountCents = parseMoneyCents(amount);

    if (!name.trim()) {
      nextErrors.name = "Enter an expense name.";
    }
    if (amountCents === null || amountCents <= 0) {
      nextErrors.amount = "Enter an amount greater than 0.";
    }
    if (!paidById || !members.some((member) => member.id === paidById)) {
      nextErrors.paidBy = "Select who paid for this expense.";
    }
    if (participantIds.length === 0) {
      nextErrors.participants = "Select at least one participant.";
    }
    if (splitMethod === "custom" && participantIds.length > 0) {
      const allocations = participantIds.map((id) => parseMoneyCents(customAmounts[id] ?? ""));
      if (allocations.some((value) => value === null || value <= 0)) {
        nextErrors.customAmounts = "Enter an amount greater than 0 for each participant.";
      } else if (allocations.reduce((sum, value) => sum + value, 0) !== amountCents) {
        nextErrors.customAmounts = "Assigned amounts must equal the total expense amount.";
      }
    }

    setErrors(nextErrors);
    return { nextErrors, amountCents };
  };

  const handleSave = () => {
    if (!isActiveMember || (isEditing && !canManageExpense)) {
      setSaveNotice(
        isEditing
          ? "Only the expense creator or trip organizer can edit this expense."
          : "Join the trip before adding an expense.",
      );
      return;
    }

    const { nextErrors, amountCents } = validate();
    if (Object.keys(nextErrors).length > 0) {
      setSaveNotice(
        nextErrors.participants || nextErrors.customAmounts
          ? "Check the participant split. Assigned amounts must equal the expense total."
          : "Check the highlighted fields before saving.",
      );
      return;
    }

    setSaveNotice("");
    const paidBy = members.find((member) => member.id === paidById);
    const allocationCents = Object.fromEntries(
      participantIds.map((id) => [id, parseMoneyCents(customAmounts[id] ?? "")]),
    );
    const settlements = Object.fromEntries(
      participantIds.map((participantId) => [
        participantId,
        expense?.settlements?.[participantId] ?? "unsettled",
      ]),
    );
    try {
      setSaving(true);
      saveExpense(tripId, {
        ...(expense ?? {}),
        id: expense?.id,
        name: name.trim(),
        amount: amountCents / 100,
        currency,
        paidBy: paidBy.name,
        paidById,
        participantIds,
        participantCount: participantIds.length,
        createdBy: expense?.createdBy ?? user.id,
        splitMethod,
        customAmounts: splitMethod === "custom" ? allocationCents : {},
        settlements,
        icon: expense?.icon ?? "receipt-outline",
      });
      navigation.goBack();
    } catch {
      setSaving(false);
      setSaveNotice("Could not save this expense. Please try again.");
    }
  };

  if (!trip) {
    return (
      <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
        <ScreenHeader title={isEditing ? "Edit expense" : "Add expense"} onBack={() => navigation.goBack()} />
        <Text style={styles.message}>This trip is no longer available.</Text>
      </SafeAreaView>
    );
  }

  if (isEditing && !expense) {
    return (
      <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
        <ScreenHeader title="Edit expense" onBack={() => navigation.goBack()} />
        <Text style={styles.message}>This expense is no longer available.</Text>
      </SafeAreaView>
    );
  }

  if (!isActiveMember) {
    return (
      <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
        <ScreenHeader title={isEditing ? "Edit expense" : "Add expense"} onBack={() => navigation.goBack()} />
        <Text style={styles.message}>Join the trip before managing expenses.</Text>
      </SafeAreaView>
    );
  }

  if (isEditing && !canManageExpense) {
    return (
      <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
        <ScreenHeader title="Edit expense" onBack={() => navigation.goBack()} />
        <Text style={styles.message}>
          Only the expense creator or trip organizer can edit this expense.
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
      <ScreenHeader
        title={isEditing ? "Edit expense" : "Add expense"}
        onBack={() => navigation.goBack()}
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <LabeledInput
            label="Expense name"
            value={name}
            onChangeText={(value) => {
              setName(value);
              setErrors((current) => ({ ...current, name: undefined }));
              setSaveNotice("");
            }}
            placeholder="e.g. Dinner"
            autoCapitalize="sentences"
            returnKeyType="next"
            error={errors.name}
          />

          <View style={styles.amountRow}>
            <LabeledInput
              label="Amount"
              value={amount}
              onChangeText={updateAmount}
              placeholder="0.00"
              keyboardType="decimal-pad"
              returnKeyType="done"
              error={errors.amount}
              style={styles.amountInputGroup}
            />
            <View style={[styles.inputGroup, styles.currencyGroup]}>
              <Text style={styles.fieldLabel}>Currency</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: openDropdown === "currency" }}
                onPress={() => toggleDropdown("currency")}
                style={styles.currencyButton}
              >
                <Text style={styles.currencyValue}>{currency}</Text>
                <Ionicons
                  name={openDropdown === "currency" ? "chevron-up" : "chevron-down"}
                  size={18}
                  color={colors.text}
                />
              </Pressable>
            </View>
          </View>
          {openDropdown === "currency" ? (
            <View style={styles.optionsPanel}>
              {CURRENCIES.map((option) => (
                <Pressable
                  key={option}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: currency === option }}
                  onPress={() => {
                    setCurrency(option);
                    setOpenDropdown(null);
                  }}
                  style={styles.optionRow}
                >
                  <Text style={styles.optionText}>
                    {option} · {CURRENCY_SYMBOLS[option]}
                  </Text>
                  {currency === option ? (
                    <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                  ) : null}
                </Pressable>
              ))}
            </View>
          ) : null}

          <View style={styles.inputGroup}>
            <DropdownButton
              label="Paid by"
              value={paidByName}
              expanded={openDropdown === "payer"}
              onPress={() => toggleDropdown("payer")}
              error={errors.paidBy}
            />
            {openDropdown === "payer" ? (
              <View style={styles.optionsPanel}>
                {members.map((member) => (
                  <Pressable
                    key={member.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: paidById === member.id }}
                    onPress={() => {
                      setPaidById(member.id);
                      setOpenDropdown(null);
                      setErrors((current) => ({ ...current, paidBy: undefined }));
                      setSaveNotice("");
                    }}
                    style={styles.optionRow}
                  >
                    <Text style={styles.optionText}>
                      {member.name}{member.id === user.id ? " (you)" : ""}
                    </Text>
                    {paidById === member.id ? (
                      <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                    ) : null}
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>

          <View style={styles.inputGroup}>
            <DropdownButton
              label="Participants"
              value={participantsLabel}
              expanded={openDropdown === "participants"}
              onPress={() => toggleDropdown("participants")}
              error={errors.participants}
            />
            {openDropdown === "participants" ? (
              <View style={styles.optionsPanel}>
                {members.map((member) => {
                  const selected = participantIds.includes(member.id);
                  return (
                    <Pressable
                      key={member.id}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: selected }}
                      onPress={() => updateParticipantSelection(member.id)}
                      style={styles.participantRow}
                    >
                      <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
                        {selected ? (
                          <Ionicons name="checkmark" size={15} color={colors.surface} />
                        ) : null}
                      </View>
                      <Text style={styles.optionText}>
                        {member.name}{member.id === user.id ? " (you)" : ""}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </View>

          <View style={styles.splitSection}>
            <Text style={styles.fieldLabel}>Split method</Text>
            <SplitOption
              title="Equally"
              description={
                parsedAmount !== null && participantIds.length > 0
                  ? `${formatAmount(parsedAmount / 100 / participantIds.length, currency)} per person`
                  : "Split evenly among selected participants"
              }
              selected={splitMethod === "equally"}
              onPress={() => selectSplitMethod("equally")}
            />
            <SplitOption
              title="Custom amounts"
              description="Set a different amount for each person"
              selected={splitMethod === "custom"}
              onPress={() => selectSplitMethod("custom")}
            />
          </View>

          {splitMethod === "custom" ? (
            <View style={styles.customSection}>
              <Text style={styles.customTitle}>Amount per participant</Text>
              {participantIds.length === 0 ? (
                <Text style={styles.helperText}>Select participants to assign amounts.</Text>
              ) : (
                participantIds.map((memberId) => {
                  const member = members.find((item) => item.id === memberId);
                  if (!member) return null;
                  return (
                    <View key={memberId} style={styles.customAmountRow}>
                      <View style={styles.customMember}>
                        <Avatar name={member.name} size={36} />
                        <Text numberOfLines={1} style={styles.customMemberName}>
                          {member.name}{member.id === user.id ? " (you)" : ""}
                        </Text>
                      </View>
                      <View style={styles.customInputWrap}>
                        {currency !== "PLN" ? (
                          <Text style={styles.customCurrency}>{CURRENCY_SYMBOLS[currency]}</Text>
                        ) : null}
                        <TextInput
                          accessibilityLabel={`Amount for ${member.name}`}
                          keyboardType="decimal-pad"
                          value={customAmounts[memberId] ?? ""}
                          onChangeText={(value) => {
                            setCustomAmounts((current) => ({
                              ...current,
                              [memberId]: normalizeMoneyInput(value),
                            }));
                            setErrors((current) => ({ ...current, customAmounts: undefined }));
                            setSaveNotice("");
                          }}
                          style={styles.customInput}
                        />
                        {currency === "PLN" ? (
                          <Text style={styles.customCurrency}>{CURRENCY_SYMBOLS[currency]}</Text>
                        ) : null}
                      </View>
                    </View>
                  );
                })
              )}
              {participantIds.length > 0 ? (
                <Text style={[styles.balanceText, !isCustomBalanced && styles.balanceError]}>
                  {errors.customAmounts ??
                    (isCustomBalanced
                      ? "Amounts match the total expense."
                      : `Assigned total: ${formatAmount(customTotal / 100, currency)} · Expense total: ${amount ? formatAmount((parsedAmount ?? 0) / 100, currency) : "—"}`)}
                </Text>
              ) : null}
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.footer}>
          {saveNotice ? (
            <View style={styles.saveNotice} accessibilityRole="alert">
              <Ionicons name="alert-circle-outline" size={19} color={colors.error} />
              <Text style={styles.saveNoticeText} accessibilityLiveRegion="polite">
                {saveNotice}
              </Text>
            </View>
          ) : null}
          <PrimaryButton
            title={isEditing ? "Save changes" : "Save expense"}
            onPress={handleSave}
            loading={saving}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function SplitOption({ title, description, selected, onPress }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.splitOption, selected && styles.splitOptionSelected]}
    >
      <View style={[styles.radio, selected && styles.radioSelected]}>
        {selected ? <View style={styles.radioDot} /> : null}
      </View>
      <View style={styles.splitCopy}>
        <Text style={styles.splitTitle}>{title}</Text>
        <Text style={styles.splitDescription}>{description}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  message: {
    margin: 24,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  inputGroup: {
    marginBottom: spacing.md,
  },
  fieldLabel: {
    marginBottom: spacing.sm,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  textInput: {
    minHeight: 50,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 13,
    backgroundColor: colors.surface,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 15,
  },
  inputError: {
    borderColor: colors.error,
  },
  errorText: {
    marginTop: 6,
    color: colors.error,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  amountRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  amountInputGroup: {
    flex: 1,
  },
  currencyGroup: {
    width: 124,
  },
  currencyButton: {
    minHeight: 50,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 13,
    backgroundColor: colors.surface,
  },
  currencyValue: {
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 15,
  },
  dropdownButton: {
    minHeight: 50,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 13,
    backgroundColor: colors.surface,
  },
  dropdownValue: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 15,
  },
  optionsPanel: {
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  optionRow: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  optionText: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 14,
  },
  participantRow: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: colors.textMuted,
    borderRadius: 6,
  },
  checkboxSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  splitSection: {
    marginTop: spacing.xs,
    gap: 9,
  },
  splitOption: {
    minHeight: 62,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "transparent",
    borderRadius: 15,
    backgroundColor: colors.surface,
  },
  splitOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: "#E7F5F0",
  },
  radio: {
    width: 21,
    height: 21,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: colors.textMuted,
    borderRadius: 11,
  },
  radioSelected: {
    borderColor: colors.primary,
  },
  radioDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: colors.primary,
  },
  splitCopy: {
    flex: 1,
  },
  splitTitle: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 14,
  },
  splitDescription: {
    marginTop: 2,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  customSection: {
    marginTop: spacing.md,
    padding: 14,
    borderRadius: 15,
    backgroundColor: colors.surface,
  },
  customTitle: {
    marginBottom: spacing.sm,
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 14,
  },
  customAmountRow: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  customMember: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  customMemberName: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  customInputWrap: {
    width: 116,
    height: 42,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    backgroundColor: colors.surface,
    overflow: "hidden",
  },
  customCurrency: {
    marginRight: 5,
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  customInput: {
    flex: 1,
    width: 0,
    minWidth: 0,
    maxWidth: "100%",
    paddingVertical: 0,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 14,
    textAlign: "right",
  },
  helperText: {
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  balanceText: {
    marginTop: spacing.sm,
    color: colors.link,
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 18,
  },
  balanceError: {
    color: colors.error,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    backgroundColor: colors.background,
  },
  saveNotice: {
    marginBottom: spacing.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#E7B8B1",
    borderRadius: 12,
    backgroundColor: "#FCEDEA",
  },
  saveNoticeText: {
    flex: 1,
    color: colors.error,
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 17,
  },
});
