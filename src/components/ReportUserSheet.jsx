import { useEffect, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import BottomSheet from "./BottomSheet";
import PrimaryButton from "./PrimaryButton";
import TextField from "./TextField";
import { colors, fonts, radius, spacing } from "../constants/theme";
import {
  MAX_REPORT_DETAILS_LENGTH,
  REPORT_REASONS,
} from "../services/reportService";

export default function ReportUserSheet({
  visible,
  userName,
  canBlock,
  onClose,
  onSubmit,
}) {
  const [reason, setReason] = useState(null);
  const [details, setDetails] = useState("");
  const [alsoBlock, setAlsoBlock] = useState(false);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setReason(null);
      setDetails("");
      setAlsoBlock(false);
      setError(null);
    }
  }, [visible]);

  const submit = async () => {
    if (!reason) {
      setError("Choose a reason for the report.");
      return;
    }
    setSaving(true);
    try {
      await onSubmit({ reason, details, alsoBlock: canBlock && alsoBlock });
    } catch {
      setError("We couldn't send your report. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet visible={visible} title={`Report ${userName}`} onClose={onClose}>
      <ScrollView
        style={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.hint}>
          Why are you reporting this user? Your report is confidential.
        </Text>
        <View accessibilityRole="radiogroup" style={styles.reasons}>
          {REPORT_REASONS.map((item) => {
            const selected = item.value === reason;
            return (
              <Pressable
                key={item.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => {
                  setReason(item.value);
                  setError(null);
                }}
                style={({ pressed }) => [
                  styles.reason,
                  selected && styles.reasonSelected,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons
                  name={selected ? "radio-button-on" : "radio-button-off"}
                  size={20}
                  color={selected ? colors.primary : colors.textMuted}
                />
                <Text style={styles.reasonLabel}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <TextField
          label="Details (optional)"
          value={details}
          onChangeText={setDetails}
          placeholder="Tell us what happened"
          maxLength={MAX_REPORT_DETAILS_LENGTH}
          multiline
          inputStyle={styles.detailsInput}
          style={styles.detailsField}
        />
        {canBlock ? (
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: alsoBlock }}
            onPress={() => setAlsoBlock((value) => !value)}
            style={styles.blockRow}
          >
            <Ionicons
              name={alsoBlock ? "checkbox" : "square-outline"}
              size={21}
              color={alsoBlock ? colors.primary : colors.textMuted}
            />
            <Text style={styles.blockLabel}>Also block {userName}</Text>
          </Pressable>
        ) : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </ScrollView>
      <PrimaryButton title="Send report" onPress={submit} loading={saving} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  scroll: { flexShrink: 1 },
  hint: {
    marginBottom: spacing.md,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  reasons: { gap: spacing.sm, marginBottom: spacing.md },
  reason: {
    minHeight: 46,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  reasonSelected: { borderColor: colors.primary },
  pressed: { opacity: 0.75 },
  reasonLabel: { color: colors.text, fontFamily: fonts.medium, fontSize: 13 },
  detailsField: { marginBottom: spacing.md },
  detailsInput: {
    height: 88,
    paddingTop: 12,
    textAlignVertical: "top",
  },
  blockRow: {
    minHeight: 40,
    marginBottom: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  blockLabel: { color: colors.text, fontFamily: fonts.medium, fontSize: 13 },
  error: {
    marginBottom: spacing.sm,
    color: colors.error,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
});
