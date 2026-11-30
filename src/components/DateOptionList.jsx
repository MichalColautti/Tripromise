import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts, radius } from "../constants/theme";
import { formatDateRange } from "../utils/dates";
import { MAX_OPTIONS } from "./OptionListEditor";
import TextLink from "./TextLink";

export default function DateOptionList({ options, onRemove, onAdd, error }) {
  return (
    <View>
      <View style={styles.list}>
        {options.map((option, index) => (
          <View key={`${option.startDate}-${option.endDate}`} style={styles.row}>
            <Ionicons name="calendar-outline" size={18} color={colors.link} />
            <Text style={styles.label}>{formatDateRange(option.startDate, option.endDate)}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove date option ${index + 1}`}
              onPress={() => onRemove(index)}
              hitSlop={8}
            >
              <Ionicons name="close-circle" size={22} color={colors.textMuted} />
            </Pressable>
          </View>
        ))}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {options.length < MAX_OPTIONS ? (
        <TextLink title="+ Add dates" onPress={onAdd} style={styles.add} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 10,
  },
  row: {
    height: 52,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  label: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 15,
  },
  error: {
    marginTop: 6,
    color: colors.error,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  add: {
    alignSelf: "flex-start",
    marginTop: 12,
  },
});
