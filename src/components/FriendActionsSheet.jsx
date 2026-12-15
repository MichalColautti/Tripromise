import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import BottomSheet from "./BottomSheet";
import { colors, fonts } from "../constants/theme";

// Opcje analogiczne do menu w czacie prywatnym.
export function getFriendActions({ isFriend, isMuted, isBlocked, hasChat }) {
  return [
    // po blokadzie zostaje tylko Report
    ...(isBlocked
      ? []
      : [
          {
            label: "View profile",
            icon: "person-circle-outline",
            action: "profile",
          },
        ]),
    ...(hasChat && !isBlocked
      ? [
          {
            label: isMuted ? "Unmute notifications" : "Mute notifications",
            icon: isMuted
              ? "notifications-outline"
              : "notifications-off-outline",
            action: "mute",
          },
        ]
      : []),
    ...(isFriend && !isBlocked
      ? [
          {
            label: "Remove friend",
            icon: "person-remove-outline",
            action: "remove",
            destructive: true,
          },
        ]
      : []),
    ...(isBlocked
      ? []
      : [
          {
            label: "Block user",
            icon: "ban-outline",
            action: "block",
            destructive: true,
          },
        ]),
    {
      label: "Report user",
      icon: "flag-outline",
      action: "report",
      destructive: true,
    },
  ];
}

export default function FriendActionsSheet({ target, onClose, onAction }) {
  const actions = target ? getFriendActions(target) : [];

  return (
    <BottomSheet
      visible={Boolean(target)}
      title={target?.name ?? ""}
      onClose={onClose}
    >
      <View accessibilityLabel="Friend options">
        {actions.map((item) => (
          <Pressable
            key={item.action}
            accessibilityRole="button"
            onPress={() => onAction(item.action)}
            style={({ pressed }) => [styles.item, pressed && styles.pressed]}
          >
            <Ionicons
              name={item.icon}
              size={20}
              color={item.destructive ? colors.error : colors.textMuted}
            />
            <Text style={[styles.label, item.destructive && styles.destructive]}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  item: {
    minHeight: 50,
    paddingHorizontal: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: 12,
  },
  pressed: { backgroundColor: "#E7ECE9" },
  label: { color: colors.text, fontFamily: fonts.medium, fontSize: 14 },
  destructive: { color: colors.error },
});
