import { StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "../constants/theme";
import { getInitials } from "../utils/text";

export default function Avatar({ name, size = 40, muted = false, style }) {
  return (
    <View
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2 },
        muted && styles.muted,
        style,
      ]}
    >
      <Text style={[styles.initials, { fontSize: size * 0.36 }, muted && styles.mutedText]}>
        {getInitials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#D9EEE8",
  },
  muted: {
    backgroundColor: "#E8ECEA",
  },
  initials: {
    color: colors.link,
    fontFamily: fonts.semiBold,
  },
  mutedText: {
    color: colors.textMuted,
  },
});
