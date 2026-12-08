import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "../constants/theme";

export default function InvitationsBanner({ invitations, onPress }) {
  const count = invitations.length;
  if (!count) return null;

  let subtitle = "Tap to review and join";
  if (count === 1) {
    const [trip] = invitations;
    const owner = trip.members.find((member) => member.id === trip.ownerId);
    subtitle = `${owner?.name ?? "Someone"} invited you to ${trip.name}`;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Trip invitations, ${count} waiting`}
      onPress={onPress}
      style={styles.banner}
    >
      <View style={styles.icon}>
        <Ionicons name="mail-unread-outline" size={20} color={colors.link} />
      </View>
      <View style={styles.content}>
        <Text style={styles.title}>
          {count === 1 ? "1 trip invitation" : `${count} trip invitations`}
        </Text>
        <Text numberOfLines={1} style={styles.subtitle}>
          {subtitle}
        </Text>
      </View>
      <View style={styles.count}>
        <Text style={styles.countText}>{count}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.link} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    minHeight: 62,
    marginBottom: 16,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    backgroundColor: "#E8F1EE",
  },
  icon: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
    backgroundColor: "#D9EEE8",
  },
  content: {
    flex: 1,
    marginLeft: 10,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 15,
    lineHeight: 20,
  },
  subtitle: {
    marginTop: 1,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 16,
  },
  count: {
    width: 24,
    height: 24,
    marginRight: 10,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: colors.link,
  },
  countText: {
    color: colors.surface,
    fontFamily: fonts.semiBold,
    fontSize: 11,
  },
});
