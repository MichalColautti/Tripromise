import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "../constants/theme";

export default function TripSectionNav({
  activeSection,
  onSelectTrip,
  onSelectExpenses,
  onOpenChat,
  style,
}) {
  return (
    <View style={[styles.row, style]}>
      <View style={styles.segmentedControl}>
        <SectionButton
          title="Trip"
          active={activeSection === "trip"}
          onPress={onSelectTrip}
        />
        <SectionButton
          title="Expenses"
          active={activeSection === "expenses"}
          onPress={onSelectExpenses}
        />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open trip chat"
        accessibilityState={{ disabled: !onOpenChat }}
        disabled={!onOpenChat}
        onPress={onOpenChat}
        style={({ pressed }) => [
          styles.chatButton,
          pressed && styles.pressed,
          !onOpenChat && styles.disabled,
        ]}
      >
        <Ionicons name="chatbubbles-outline" size={21} color={colors.text} />
      </Pressable>
    </View>
  );
}

function SectionButton({ title, active, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active, disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.sectionButton,
        active && styles.sectionButtonActive,
        pressed && styles.pressed,
        !onPress && styles.disabled,
      ]}
    >
      <Text style={[styles.sectionLabel, active && styles.sectionLabelActive]}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 20,
  },
  segmentedControl: {
    flex: 1,
    flexDirection: "row",
    padding: 4,
    gap: 4,
    borderRadius: 24,
    backgroundColor: "#ECEFEA",
  },
  sectionButton: {
    flex: 1,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
  },
  sectionButtonActive: {
    backgroundColor: colors.primary,
  },
  sectionLabel: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 14,
  },
  sectionLabelActive: {
    color: colors.onPrimary,
  },
  chatButton: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
    backgroundColor: colors.surface,
    shadowColor: "#173D33",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1,
  },
  pressed: {
    opacity: 0.65,
  },
  disabled: {
    opacity: 0.45,
  },
});
