import { StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "../constants/theme";

export default function StepProgress({ step, total }) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>
        Step {step} of {total}
      </Text>
      <View style={styles.bars}>
        {Array.from({ length: total }, (_, index) => (
          <View key={index} style={[styles.bar, index < step && styles.activeBar]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 16,
    marginHorizontal: 24,
  },
  label: {
    color: colors.textMuted,
    fontFamily: fonts.semiBold,
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginBottom: 8,
  },
  bars: {
    flexDirection: "row",
    gap: 6,
  },
  bar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  activeBar: {
    backgroundColor: colors.primary,
  },
});
