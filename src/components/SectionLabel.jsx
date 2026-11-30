import { StyleSheet, Text } from "react-native";

import { colors, fonts } from "../constants/theme";

export default function SectionLabel({ children, style }) {
  return <Text style={[styles.label, style]}>{children}</Text>;
}

const styles = StyleSheet.create({
  label: {
    marginBottom: 10,
    color: colors.textMuted,
    fontFamily: fonts.semiBold,
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
});
