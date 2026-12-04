import { useRef, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { colors, fonts, radius } from "../constants/theme";
import useAuth from "../hooks/useAuth";

export default function AccountMenu() {
  const { logOut } = useAuth();
  const triggerRef = useRef(null);
  const [dialog, setDialog] = useState(null);
  const [signingOut, setSigningOut] = useState(false);
  const [menuTop, setMenuTop] = useState(48);

  const openMenu = () => {
    if (Platform.OS === "android") {
      setMenuTop(82);
      setDialog("menu");
      return;
    }

    const trigger = triggerRef.current;

    if (!trigger?.measureInWindow) {
      setMenuTop(48);
      setDialog("menu");
      return;
    }

    trigger.measureInWindow((_x, y, _width, height) => {
      setMenuTop(Math.round(y + height + 4));
      setDialog("menu");
    });
  };

  const confirmLogOut = async () => {
    setSigningOut(true);

    try {
      await logOut();
    } catch (error) {
      console.error("Failed to log out:", error);
      setSigningOut(false);
      setDialog("error");
    }
  };

  const menuItems = [
    {
      key: "logout",
      label: "Log out",
      icon: "log-out-outline",
      onPress: () => setDialog("confirm"),
    },
  ];

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open account menu"
        accessibilityHint="Opens account options"
        hitSlop={8}
        onPress={openMenu}
        ref={triggerRef}
        style={({ pressed }) => [styles.trigger, pressed && styles.pressed]}
      >
        <Ionicons name="ellipsis-vertical" size={22} color={colors.text} />
      </Pressable>

      <Modal
        animationType="fade"
        onRequestClose={() => setDialog(null)}
        statusBarTranslucent
        transparent
        visible={dialog !== null}
      >
        <View style={styles.modalRoot}>
          <Pressable
            accessibilityLabel="Close menu"
            onPress={() => setDialog(null)}
            style={StyleSheet.absoluteFill}
          />

          {dialog === "menu" ? (
            <View style={[styles.menu, { top: menuTop }]}>
              {menuItems.map((item) => (
                <Pressable
                  key={item.key}
                  accessibilityRole="button"
                  onPress={item.onPress}
                  style={({ pressed }) => [
                    styles.menuItem,
                    pressed && styles.menuItemPressed,
                  ]}
                >
                  <Ionicons name={item.icon} size={19} color={colors.error} />
                  <Text style={styles.logOutLabel}>{item.label}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}

          {dialog === "confirm" ? (
            <View style={styles.confirmation}>
              <Text style={styles.title}>Log out?</Text>
              <Text style={styles.message}>
                Are you sure you want to log out?
              </Text>
              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  disabled={signingOut}
                  onPress={() => setDialog(null)}
                  style={({ pressed }) => [
                    styles.actionButton,
                    styles.cancelButton,
                    pressed && styles.actionPressed,
                  ]}
                >
                  <Text style={styles.cancelLabel}>No</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  disabled={signingOut}
                  onPress={confirmLogOut}
                  style={({ pressed }) => [
                    styles.actionButton,
                    styles.confirmButton,
                    pressed && styles.actionPressed,
                  ]}
                >
                  <Text style={styles.confirmLabel}>
                    {signingOut ? "..." : "Yes"}
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          {dialog === "error" ? (
            <View style={styles.confirmation}>
              <Text style={styles.title}>Could not log out</Text>
              <Text style={styles.message}>Please try again.</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setDialog(null)}
                style={[styles.actionButton, styles.confirmButton, styles.okButton]}
              >
                <Text style={styles.confirmLabel}>OK</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </Modal>
    </>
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
  modalRoot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  menu: {
    position: "absolute",
    right: 0,
    minWidth: 168,
    paddingVertical: 6,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    shadowColor: "#173D33",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 8,
  },
  menuItem: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
  },
  menuItemPressed: {
    backgroundColor: "#FCEDEA",
  },
  logOutLabel: {
    color: colors.error,
    fontFamily: fonts.semiBold,
    fontSize: 15,
  },
  confirmation: {
    width: "90%",
    maxWidth: 360,
    padding: 24,
    borderRadius: 20,
    backgroundColor: colors.surface,
    shadowColor: "#173D33",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 10,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 20,
  },
  message: {
    marginTop: 8,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 21,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 24,
  },
  actionButton: {
    minWidth: 76,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    borderRadius: 13,
  },
  cancelButton: {
    backgroundColor: colors.background,
  },
  confirmButton: {
    backgroundColor: colors.error,
  },
  okButton: {
    alignSelf: "flex-end",
    marginTop: 24,
  },
  actionPressed: {
    opacity: 0.75,
  },
  cancelLabel: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 14,
  },
  confirmLabel: {
    color: colors.surface,
    fontFamily: fonts.semiBold,
    fontSize: 14,
  },
});
