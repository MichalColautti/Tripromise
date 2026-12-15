import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "../constants/theme";

export default function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal
      animationType="fade"
      onRequestClose={onCancel}
      transparent
      visible={visible}
    >
      <View style={styles.overlay}>
        <Pressable
          accessibilityLabel="Close dialog"
          onPress={onCancel}
          style={styles.scrim}
        />
        <View accessibilityRole="alert" style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          {message ? <Text style={styles.message}>{message}</Text> : null}
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={onCancel}
              style={({ pressed }) => [styles.button, pressed && styles.pressed]}
            >
              <Text style={styles.label}>{onConfirm ? "Cancel" : "Close"}</Text>
            </Pressable>
            {onConfirm ? (
              <Pressable
                accessibilityRole="button"
                onPress={onConfirm}
                style={({ pressed }) => [
                  styles.button,
                  styles.destructiveButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.label, styles.destructiveLabel]}>
                  {confirmLabel}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    backgroundColor: "rgba(23, 61, 51, 0.32)",
  },
  scrim: { ...StyleSheet.absoluteFillObject },
  card: {
    width: "100%",
    maxWidth: 380,
    padding: 20,
    borderRadius: 20,
    backgroundColor: colors.surface,
    shadowColor: "#173D33",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 10,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 17,
    lineHeight: 23,
  },
  message: {
    marginTop: 8,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 21,
  },
  actions: {
    marginTop: 20,
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
  },
  button: {
    minWidth: 76,
    minHeight: 42,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  destructiveButton: {
    borderColor: "#F2C6BD",
    backgroundColor: "#FCEAE6",
  },
  pressed: { opacity: 0.75 },
  label: { color: colors.text, fontFamily: fonts.semiBold, fontSize: 12 },
  destructiveLabel: { color: colors.error },
});
