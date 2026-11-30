import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "../constants/theme";

export default function SegmentedControl({ options, value, onChange, style }) {
  return (
    <View style={[styles.container, style]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.segment, selected && styles.selected]}
          >
            <Text style={[styles.label, selected && styles.selectedLabel]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 44,
    padding: 3,
    borderRadius: 15,
    flexDirection: "row",
    backgroundColor: "#E8F1EE",
  },
  segment: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
  },
  selected: {
    backgroundColor: colors.surface,
    shadowColor: "#173D33",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  label: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  selectedLabel: {
    color: colors.text,
    fontFamily: fonts.semiBold,
  },
});
