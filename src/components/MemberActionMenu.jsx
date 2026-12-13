import { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, fonts } from "../constants/theme";

export default function MemberActionMenu({
  member,
  userId,
  onClose,
  onViewProfile,
  onAddReview,
  removeLabel,
  onRemove,
}) {
  const [displayedMember, setDisplayedMember] = useState(member);
  const [displayedRemoveLabel, setDisplayedRemoveLabel] = useState(removeLabel);

  useEffect(() => {
    if (member) {
      setDisplayedMember(member);
      setDisplayedRemoveLabel(removeLabel);
    }
  }, [member, removeLabel]);

  return (
    <Modal
      visible={!!member}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.menu} onPress={() => {}}>
          <Text style={styles.title}>{displayedMember?.name}</Text>

          <Pressable style={styles.option} onPress={onViewProfile}>
            <View style={styles.optionContent}>
              <Ionicons name="person-outline" size={20} color={colors.text} />
              <Text style={styles.optionText}>View profile</Text>
            </View>
          </Pressable>

          {onAddReview && displayedMember && displayedMember.id !== userId && (
            <Pressable style={styles.option} onPress={onAddReview}>
              <View style={styles.optionContent}>
                <Ionicons name="star-outline" size={20} color={colors.text} />
                <Text style={styles.optionText}>Add review</Text>
              </View>
            </Pressable>
          )}

          {onRemove ? (
            <Pressable style={styles.option} onPress={onRemove}>
              <View style={styles.optionContent}>
                <Ionicons
                  name="person-remove-outline"
                  size={20}
                  color={colors.error}
                />
                <Text style={[styles.optionText, styles.destructiveText]}>
                  {displayedRemoveLabel}
                </Text>
              </View>
            </Pressable>
          ) : null}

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
  optionContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  optionText: {
    fontFamily: fonts.medium,
    fontSize: 15,
    color: colors.text,
  },
  destructiveText: {
    color: colors.error,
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
