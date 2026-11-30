import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts, radius } from "../constants/theme";

export default function SelectField({ value, placeholder, icon, onPress, error }) {
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={[styles.field, error && styles.fieldError]}
      >
        <Ionicons name={icon} size={18} color={colors.link} />
        <Text style={[styles.value, !value && styles.placeholder]}>{value || placeholder}</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    height: 56,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  fieldError: {
    borderColor: colors.error,
  },
  value: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 15,
  },
  placeholder: {
    color: colors.textMuted,
    fontFamily: fonts.regular,
  },
  error: {
    marginTop: 6,
    color: colors.error,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
});
