import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "../constants/theme";

export default function TripInfoRow({ icon, label, value, muted = false }) {
  return (
    <View style={styles.row}>
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={18} color={colors.link} />
      </View>
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        <Text style={[styles.value, muted && styles.muted]}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#D9EEE8",
  },
  text: {
    flex: 1,
  },
  label: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 12,
  },
  value: {
    marginTop: 1,
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 15,
  },
  muted: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
  },
});
