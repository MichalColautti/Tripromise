import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import SectionLabel from "../../components/SectionLabel";
import TripCover from "../../components/TripCover";
import { colors, fonts, spacing } from "../../constants/theme";
import { coverColors, coverIcons } from "../../constants/tripCovers";

export default function CoverStep({ draft, updateDraft }) {
  const setCover = (change) => updateDraft({ cover: { ...draft.cover, ...change } });

  return (
    <>
      <View style={styles.preview}>
        <TripCover cover={draft.cover} size={104} />
        <Text numberOfLines={2} style={styles.previewName}>
          {draft.name.trim() || "Your trip"}
        </Text>
      </View>

      <SectionLabel>Colour</SectionLabel>
      <View style={styles.grid}>
        {coverColors.map((color) => {
          const selected = draft.cover.color === color;
          return (
            <Pressable
              key={color}
              accessibilityRole="radio"
              accessibilityLabel={`Colour ${color}`}
              accessibilityState={{ checked: selected }}
              onPress={() => setCover({ color })}
              style={[styles.swatch, { backgroundColor: color }, selected && styles.selectedSwatch]}
            >
              {selected ? <Ionicons name="checkmark" size={20} color="#FFFFFF" /> : null}
            </Pressable>
          );
        })}
      </View>

      <SectionLabel style={styles.sectionGap}>Icon</SectionLabel>
      <View style={styles.grid}>
        {coverIcons.map((icon) => {
          const selected = draft.cover.icon === icon;
          return (
            <Pressable
              key={icon}
              accessibilityRole="radio"
              accessibilityLabel={`Icon ${icon}`}
              accessibilityState={{ checked: selected }}
              onPress={() => setCover({ icon })}
              style={[styles.iconTile, selected && { borderColor: draft.cover.color }]}
            >
              <Ionicons
                name={icon}
                size={24}
                color={selected ? draft.cover.color : colors.textMuted}
              />
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  preview: {
    alignItems: "center",
    marginBottom: spacing.xl,
  },
  previewName: {
    marginTop: spacing.md,
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 18,
    textAlign: "center",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  swatch: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  selectedSwatch: {
    borderWidth: 3,
    borderColor: colors.surface,
    shadowColor: "#173D33",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  iconTile: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "transparent",
    backgroundColor: colors.surface,
  },
  sectionGap: {
    marginTop: spacing.xl,
  },
});
