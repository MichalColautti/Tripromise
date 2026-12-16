import { Ionicons } from "@expo/vector-icons";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import BottomSheet from "../../components/BottomSheet";
import PrimaryButton from "../../components/PrimaryButton";
import TripCover from "../../components/TripCover";
import { colors, fonts, spacing } from "../../constants/theme";
import { coverColors, coverIcons } from "../../constants/tripCovers";

export default function EditCoverSheet({
  visible,
  cover,
  onChange,
  onClose,
  onApply,
}) {
  return (
    <BottomSheet visible={visible} title="Edit cover" onClose={onClose}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.preview}>
          <TripCover cover={cover} size={104} />
        </View>

        <Text style={styles.sectionLabel}>Colour</Text>
        <View style={styles.colourGrid}>
          {coverColors.map((colour) => {
            const selected = cover.color === colour;
            return (
              <Pressable
                key={colour}
                accessibilityRole="radio"
                accessibilityLabel={`Colour ${colour}`}
                accessibilityState={{ checked: selected }}
                onPress={() => onChange({ ...cover, color: colour })}
                style={[
                  styles.colourOption,
                  { backgroundColor: colour },
                  selected && styles.selectedColour,
                ]}
              >
                {selected ? (
                  <Ionicons name="checkmark" size={19} color="#FFFFFF" />
                ) : null}
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.sectionLabel, styles.iconHeading]}>Icon</Text>
        <View style={styles.iconGrid}>
          {coverIcons.map((icon) => {
            const selected = cover.icon === icon;
            return (
              <Pressable
                key={icon}
                accessibilityRole="radio"
                accessibilityLabel={`Icon ${icon}`}
                accessibilityState={{ checked: selected }}
                onPress={() => onChange({ ...cover, icon })}
                style={[
                  styles.iconOption,
                  selected && { borderColor: cover.color },
                ]}
              >
                <Ionicons
                  name={icon}
                  size={23}
                  color={selected ? cover.color : colors.textMuted}
                />
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <PrimaryButton title="Apply" onPress={onApply} style={styles.applyButton} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  scroll: {
    maxHeight: 450,
  },
  content: {
    paddingBottom: spacing.md,
  },
  preview: {
    alignItems: "center",
    marginBottom: spacing.lg,
  },
  sectionLabel: {
    marginBottom: spacing.sm,
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 14,
  },
  colourGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    paddingHorizontal: 4,
  },
  colourOption: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 21,
  },
  selectedColour: {
    borderWidth: 3,
    borderColor: colors.surface,
    shadowColor: "#173D33",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 3,
  },
  iconHeading: {
    marginTop: spacing.lg,
  },
  iconGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 2,
  },
  iconOption: {
    width: 54,
    height: 54,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "transparent",
    borderRadius: 16,
    backgroundColor: colors.surface,
    shadowColor: "#173D33",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 1,
  },
  applyButton: {
    marginTop: spacing.sm,
  },
});
