import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "../constants/theme";
import {
  WEEKDAYS,
  formatMonthTitle,
  getMonthWeeks,
  parseISODate,
  todayISO,
} from "../utils/dates";
import IconButton from "./IconButton";

export default function DateRangeCalendar({ startDate, endDate, onChange }) {
  const initial = startDate ? parseISODate(startDate) : new Date();
  const [cursor, setCursor] = useState({
    year: initial.getFullYear(),
    month: initial.getMonth(),
  });
  const today = todayISO();
  const weeks = getMonthWeeks(cursor.year, cursor.month);
  const now = new Date();
  const isCurrentMonth =
    cursor.year === now.getFullYear() && cursor.month === now.getMonth();

  const moveMonth = (delta) => {
    setCursor(({ year, month }) => {
      const date = new Date(year, month + delta, 1);
      return { year: date.getFullYear(), month: date.getMonth() };
    });
  };

  const selectDay = (day) => {
    if (!startDate || endDate || day < startDate) {
      onChange({ startDate: day, endDate: null });
    } else {
      onChange({ startDate, endDate: day });
    }
  };

  return (
    <View>
      <View style={styles.header}>
        <IconButton
          icon="chevron-back"
          onPress={isCurrentMonth ? undefined : () => moveMonth(-1)}
          accessibilityLabel="Previous month"
          style={isCurrentMonth && styles.hidden}
        />
        <Text style={styles.month}>{formatMonthTitle(cursor.year, cursor.month)}</Text>
        <IconButton
          icon="chevron-forward"
          onPress={() => moveMonth(1)}
          accessibilityLabel="Next month"
        />
      </View>

      <View style={styles.week}>
        {WEEKDAYS.map((weekday) => (
          <Text key={weekday} style={styles.weekday}>
            {weekday}
          </Text>
        ))}
      </View>

      {weeks.map((week, weekIndex) => (
        <View key={weekIndex} style={styles.week}>
          {week.map((day, dayIndex) => {
            if (!day) {
              return <View key={dayIndex} style={styles.cell} />;
            }
            const past = day < today;
            const edge = day === startDate || day === endDate;
            const inRange = startDate && endDate && day > startDate && day < endDate;
            return (
              <Pressable
                key={day}
                accessibilityRole="button"
                accessibilityState={{ disabled: past, selected: edge }}
                disabled={past}
                onPress={() => selectDay(day)}
                style={[styles.cell, inRange && styles.inRange]}
              >
                <View style={[styles.day, edge && styles.edgeDay]}>
                  <Text
                    style={[
                      styles.dayLabel,
                      past && styles.pastLabel,
                      day === today && styles.todayLabel,
                      edge && styles.edgeLabel,
                    ]}
                  >
                    {parseISODate(day).getDate()}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  hidden: {
    opacity: 0,
  },
  month: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 16,
  },
  week: {
    flexDirection: "row",
  },
  weekday: {
    flex: 1,
    textAlign: "center",
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 12,
    marginBottom: 6,
  },
  cell: {
    flex: 1,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  inRange: {
    backgroundColor: "#D9EEE8",
  },
  day: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  edgeDay: {
    backgroundColor: colors.primary,
  },
  dayLabel: {
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 14,
  },
  pastLabel: {
    color: colors.border,
  },
  todayLabel: {
    color: colors.link,
    fontFamily: fonts.bold,
  },
  edgeLabel: {
    color: "#FFFFFF",
    fontFamily: fonts.semiBold,
  },
});
