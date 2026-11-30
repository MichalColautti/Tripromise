import { useEffect, useState } from "react";
import { StyleSheet, Text } from "react-native";

import { colors, fonts, spacing } from "../constants/theme";
import { countNights, formatDateRange } from "../utils/dates";
import BottomSheet from "./BottomSheet";
import DateRangeCalendar from "./DateRangeCalendar";
import PrimaryButton from "./PrimaryButton";

export default function DateRangeSheet({ visible, title, initialRange, onClose, onConfirm }) {
  const [range, setRange] = useState({ startDate: null, endDate: null });

  useEffect(() => {
    if (visible) {
      setRange(initialRange ?? { startDate: null, endDate: null });
    }
  }, [visible, initialRange]);

  const nights = range.startDate ? countNights(range.startDate, range.endDate) : 0;
  const summary = range.startDate
    ? `${formatDateRange(range.startDate, range.endDate)}${nights > 0 ? ` · ${nights} ${nights === 1 ? "night" : "nights"}` : ""}`
    : "Tap the first day, then the last day.";

  return (
    <BottomSheet visible={visible} title={title} onClose={onClose}>
      <DateRangeCalendar
        startDate={range.startDate}
        endDate={range.endDate}
        onChange={setRange}
      />
      <Text style={styles.summary}>{summary}</Text>
      <PrimaryButton
        title="Confirm dates"
        disabled={!range.startDate}
        onPress={() =>
          onConfirm({ startDate: range.startDate, endDate: range.endDate ?? range.startDate })
        }
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  summary: {
    marginVertical: spacing.md,
    textAlign: "center",
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
});
