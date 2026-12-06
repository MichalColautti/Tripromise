import { Modal, Pressable, StyleSheet, Text } from "react-native";
import { colors, fonts } from "../constants/theme";

export default function MemberActionMenu({
  member,
  userId,
  onClose,
  onViewProfile,
  onAddReview,
}) {
  return (
    <Modal
      visible={!!member}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.menu} onPress={() => {}}>
          <Text style={styles.title}>{member?.name}</Text>

          <Pressable style={styles.option} onPress={onViewProfile}>
            <Text style={styles.optionText}>View profile</Text>
          </Pressable>

          {member && member.id !== userId && (
            <Pressable style={styles.option} onPress={onAddReview}>
              <Text style={styles.optionText}>Add review</Text>
            </Pressable>
          )}

          <Pressable style={styles.cancel} onPress={onClose}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  menu: {
    width: "100%",
    maxWidth: 320,
    padding: 20,
    borderRadius: 18,
    backgroundColor: colors.surface,
    gap: 8,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.text,
    marginBottom: 8,
  },
  option: {
    paddingVertical: 13,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  optionText: {
    fontFamily: fonts.medium,
    fontSize: 15,
    color: colors.text,
  },
  cancel: {
    marginTop: 6,
    paddingVertical: 12,
    alignItems: "center",
  },
  cancelText: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.textMuted,
  },
});
