import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "../constants/theme";
import useInvitations from "../hooks/useInvitations";

export default function NotificationBell() {
  const navigation = useNavigation();
  const { count } = useInvitations();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Notifications, ${count} new`}
      hitSlop={8}
      onPress={() => navigation.navigate("Notifications")}
      style={({ pressed }) => [styles.trigger, pressed && styles.pressed]}
    >
      <Ionicons name="notifications-outline" size={22} color={colors.text} />
      {count > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{count > 9 ? "9+" : count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  trigger: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
  },
  pressed: {
    backgroundColor: "rgba(23, 61, 51, 0.08)",
  },
  badge: {
    position: "absolute",
    top: 3,
    right: 1,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
    backgroundColor: colors.primary,
  },
  badgeText: {
    color: colors.surface,
    fontFamily: fonts.bold,
    fontSize: 10,
    lineHeight: 13,
  },
});
