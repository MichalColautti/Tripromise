import { useRef, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import {
  Animated,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import Avatar from "./Avatar";
import { colors, fonts } from "../constants/theme";
import { useNavigation } from "@react-navigation/native";

function ChatMenu({ chat, isMuted, onMute, onClose, onBack, onShowDialog }) {
  const navigation = useNavigation();
  const isGroup = chat.kind === "trip";
  const actions = isGroup
    ? [
        { label: "Trip details", icon: "map-outline", action: "details" },
        {
          label: "Participants",
          icon: "people-outline",
          action: "participants",
        },
        {
          label: isMuted ? "Unmute notifications" : "Mute notifications",
          icon: isMuted ? "notifications-outline" : "notifications-off-outline",
          action: "mute",
        },
        {
          label: "Leave chat",
          icon: "exit-outline",
          action: "leave",
          destructive: true,
        },
      ]
    : [
        {
          label: "View profile",
          icon: "person-circle-outline",
          action: "profile",
        },
        {
          label: isMuted ? "Unmute notifications" : "Mute notifications",
          icon: isMuted ? "notifications-outline" : "notifications-off-outline",
          action: "mute",
        },
        {
          label: "Block user",
          icon: "ban-outline",
          action: "block",
          destructive: true,
        },
        {
          label: "Report user",
          icon: "flag-outline",
          action: "report",
          destructive: true,
        },
      ];

  const runAction = (action) => {
    onClose();
    if (action === "mute") {
      onMute();
      return;
    }
    if (action === "details") {
      onShowDialog({
        title: chat.name,
        message: chat.details || "Trip details will appear here.",
      });
      return;
    }
    if (action === "participants") {
      onShowDialog({
        title: "Participants",
        message:
          (chat.participantNames || []).join("\n") || "No participants yet.",
      });
      return;
    }
    if (action === "profile") {
      navigation.navigate("UserProfile", {
        userId: chat.id,
      });
      return;
    }
    if (action === "leave") {
      onShowDialog({
        title: "Leave chat?",
        message: `You’ll leave ${chat.name}.`,
        actions: [
          { label: "Cancel", variant: "secondary" },
          { label: "Leave chat", variant: "destructive", onPress: onBack },
        ],
      });
      return;
    }
    const title =
      action === "block" ? `Block ${chat.name}?` : `Report ${chat.name}?`;
    onShowDialog({
      title,
      message: "This action is a demo and won’t be sent.",
      actions: [
        { label: "Cancel", variant: "secondary" },
        {
          label: action === "block" ? "Block" : "Report",
          variant: "destructive",
        },
      ],
    });
  };

  return (
    <>
      <Pressable
        accessibilityLabel="Close chat menu"
        onPress={onClose}
        style={styles.menuDismiss}
      />
      <View accessibilityLabel="Chat options" style={styles.menu}>
        {actions.map((item) => (
          <Pressable
            key={item.action}
            accessibilityRole="button"
            onPress={() => runAction(item.action)}
            style={({ pressed }) => [
              styles.menuItem,
              pressed && styles.menuItemPressed,
            ]}
          >
            <Ionicons
              name={item.icon}
              size={19}
              color={item.destructive ? colors.error : colors.textMuted}
            />
            <Text
              style={[
                styles.menuLabel,
                item.destructive && styles.destructiveLabel,
              ]}
            >
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </>
  );
}

function Message({ message, kind }) {
  const mine = Boolean(message.mine);
  return (
    <View
      style={[
        styles.messageRow,
        mine ? styles.messageRowMine : styles.messageRowOther,
      ]}
    >
      {!mine && kind === "trip" ? (
        <Avatar name={message.sender} size={30} />
      ) : null}
      <View
        style={[
          styles.messageColumn,
          mine ? styles.mineColumn : styles.otherColumn,
        ]}
      >
        {!mine && kind === "trip" ? (
          <Text style={styles.senderName}>{message.sender}</Text>
        ) : null}
        <View
          style={[
            styles.bubble,
            mine ? styles.ownBubble : styles.incomingBubble,
          ]}
        >
          <Text style={[styles.messageText, mine && styles.ownMessageText]}>
            {message.text}
          </Text>
        </View>
        <Text style={[styles.messageTime, mine && styles.ownMessageTime]}>
          {message.time}
        </Text>
      </View>
    </View>
  );
}

export default function ChatConversation({ chat, onBack }) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [messages, setMessages] = useState(chat.messages || []);
  const [draft, setDraft] = useState("");
  const [menuVisible, setMenuVisible] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [optionsPulse] = useState(() => new Animated.Value(1));
  const listRef = useRef(null);
  const isGroup = chat.kind === "trip";
  const optionsPulseOpacity = optionsPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.75, 0],
  });
  const optionsPulseScale = optionsPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1.28],
  });

  const toggleMenu = () => {
    setMenuVisible((visible) => !visible);
    optionsPulse.stopAnimation();
    optionsPulse.setValue(0);
    Animated.timing(optionsPulse, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  };

  const showDialog = (nextDialog) => {
    setDialog({
      ...nextDialog,
      actions: nextDialog.actions || [{ label: "Close", variant: "primary" }],
    });
  };

  const runDialogAction = (action) => {
    setDialog(null);
    action.onPress?.();
  };

  const scrollToLatestMessage = (_contentWidth, contentHeight) => {
    const scroll = () => {
      if (Platform.OS === "web") {
        listRef.current
          ?.getScrollResponder?.()
          ?.scrollToEnd({ animated: true });
        return;
      }
      if (Platform.OS === "android" && typeof contentHeight === "number") {
        listRef.current?.scrollToOffset({
          offset: contentHeight,
          animated: true,
        });
        return;
      }
      listRef.current?.scrollToEnd({ animated: true });
    };

    if (Platform.OS === "web") {
      requestAnimationFrame(scroll);
      return;
    }

    requestAnimationFrame(() => {
      requestAnimationFrame(scroll);
    });
  };

  const sendMessage = () => {
    const text = draft.trim();
    if (!text) return;
    const time = new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date());
    setMessages((current) => [
      ...current,
      { id: `${Date.now()}`, text, time, mine: true },
    ]);
    setDraft("");
  };

  const insertEmoji = () =>
    setDraft((current) => `${current}${current ? " " : ""}😊`);

  return (
    <SafeAreaView edges={["bottom"]} style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={
          Platform.OS === "android" || Platform.OS === "ios"
            ? "padding"
            : "height"
        }
        keyboardVerticalOffset={Platform.OS === "android" ? insets.top : 0}
        style={styles.keyboardView}
      >
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to chats"
            onPress={onBack}
            style={styles.headerIconButton}
          >
            <Ionicons name="chevron-back" size={23} color={colors.text} />
          </Pressable>
          {isGroup ? (
            <View style={styles.groupAvatar}>
              <Ionicons name="people-outline" size={22} color={colors.link} />
            </View>
          ) : (
            <Avatar
              name={chat.name}
              size={42}
              onPress={() =>
                navigation.navigate("UserProfile", {
                  userId: chat.id,
                })
              }
            />
          )}
          <View style={styles.headerText}>
            <Text numberOfLines={1} style={styles.headerName}>
              {chat.name}
            </Text>
            <Text style={styles.headerSubtitle}>
              {isGroup
                ? `${chat.participantCount} participants`
                : "Tripromise friend"}
              {isMuted ? " · Muted" : ""}
            </Text>
          </View>
          <View style={styles.optionsButtonWrap}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Chat options"
              accessibilityState={{ expanded: menuVisible }}
              onPress={toggleMenu}
              style={styles.headerIconButton}
            >
              <Ionicons
                name="ellipsis-vertical"
                size={21}
                color={colors.text}
              />
            </Pressable>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.optionsPulseRing,
                {
                  opacity: optionsPulseOpacity,
                  transform: [{ scale: optionsPulseScale }],
                },
              ]}
            />
          </View>
        </View>

        <View style={styles.conversationBody}>
          <View style={styles.dayPill}>
            <Text style={styles.dayText}>Recent messages</Text>
          </View>
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <Message message={item} kind={chat.kind} />
            )}
            contentContainerStyle={styles.messageList}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={scrollToLatestMessage}
          />
        </View>

        <View style={styles.composer}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add emoji"
            onPress={insertEmoji}
            style={styles.emojiButton}
          >
            <Ionicons name="happy-outline" size={23} color={colors.textMuted} />
          </Pressable>
          <TextInput
            accessibilityLabel="Message"
            multiline
            onChangeText={setDraft}
            onSubmitEditing={sendMessage}
            placeholder="Message"
            placeholderTextColor={colors.textMuted}
            returnKeyType="send"
            style={styles.messageInput}
            value={draft}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send message"
            accessibilityState={{ disabled: !draft.trim() }}
            disabled={!draft.trim()}
            onPress={sendMessage}
            style={[
              styles.sendButton,
              !draft.trim() && styles.sendButtonDisabled,
            ]}
          >
            <Ionicons name="arrow-up" size={21} color={colors.surface} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
      {menuVisible ? (
        <ChatMenu
          chat={chat}
          isMuted={isMuted}
          onMute={() => setIsMuted((muted) => !muted)}
          onClose={() => setMenuVisible(false)}
          onBack={onBack}
          onShowDialog={showDialog}
        />
      ) : null}
      {dialog ? (
        <Modal
          animationType="fade"
          onRequestClose={() => setDialog(null)}
          transparent
          visible
        >
          <View style={styles.dialogOverlay}>
            <Pressable
              accessibilityLabel="Close dialog"
              onPress={() => setDialog(null)}
              style={styles.dialogScrim}
            />
            <View accessibilityRole="alert" style={styles.dialogCard}>
              <Text style={styles.dialogTitle}>{dialog.title}</Text>
              <Text style={styles.dialogMessage}>{dialog.message}</Text>
              <View style={styles.dialogActions}>
                {dialog.actions.map((action) => (
                  <Pressable
                    key={action.label}
                    accessibilityRole="button"
                    onPress={() => runDialogAction(action)}
                    style={({ pressed }) => [
                      styles.dialogButton,
                      action.variant === "primary" &&
                        styles.dialogPrimaryButton,
                      action.variant === "destructive" &&
                        styles.dialogDestructiveButton,
                      pressed && styles.dialogButtonPressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dialogButtonLabel,
                        action.variant === "primary" &&
                          styles.dialogPrimaryLabel,
                        action.variant === "destructive" &&
                          styles.dialogDestructiveLabel,
                      ]}
                    >
                      {action.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  keyboardView: { flex: 1 },
  header: {
    minHeight: 68,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  headerIconButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
  },
  optionsButtonWrap: {
    width: 40,
    height: 40,
    position: "relative",
  },
  optionsPulseRing: {
    position: "absolute",
    top: -3,
    right: -3,
    bottom: -3,
    left: -3,
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: 23,
  },
  groupAvatar: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 21,
    backgroundColor: "#D9EEE8",
  },
  headerText: { flex: 1, minWidth: 0 },
  headerName: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 15,
    lineHeight: 20,
  },
  headerSubtitle: {
    marginTop: 1,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 16,
  },
  conversationBody: { flex: 1, paddingHorizontal: 16 },
  dayPill: {
    alignSelf: "center",
    marginTop: 14,
    marginBottom: 8,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: "#E7ECE9",
  },
  dayText: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 10,
  },
  messageList: { paddingTop: 8, paddingBottom: 14, gap: 15 },
  messageRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  messageRowMine: { justifyContent: "flex-end" },
  messageRowOther: { justifyContent: "flex-start" },
  messageColumn: { maxWidth: "82%" },
  mineColumn: { alignItems: "flex-end" },
  otherColumn: { alignItems: "flex-start" },
  senderName: {
    marginBottom: 4,
    paddingLeft: 2,
    color: colors.textMuted,
    fontFamily: fonts.semiBold,
    fontSize: 10,
  },
  bubble: { paddingHorizontal: 13, paddingVertical: 10, borderRadius: 17 },
  ownBubble: { borderBottomRightRadius: 5, backgroundColor: colors.primary },
  incomingBubble: {
    borderBottomLeftRadius: 5,
    backgroundColor: colors.surface,
  },
  messageText: {
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  ownMessageText: { color: colors.surface },
  messageTime: {
    marginTop: 4,
    paddingHorizontal: 3,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 9,
    lineHeight: 13,
  },
  ownMessageTime: { textAlign: "right" },
  composer: {
    minHeight: 64,
    paddingHorizontal: 13,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 7,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  emojiButton: {
    width: 38,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  messageInput: {
    flex: 1,
    maxHeight: 104,
    minHeight: 42,
    paddingHorizontal: 14,
    paddingTop: 11,
    paddingBottom: 9,
    borderRadius: 21,
    color: colors.text,
    backgroundColor: colors.background,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  sendButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
    backgroundColor: colors.primary,
  },
  sendButtonDisabled: { opacity: 0.55 },
  menuDismiss: { ...StyleSheet.absoluteFillObject, zIndex: 2 },
  menu: {
    position: "absolute",
    zIndex: 3,
    top: 56,
    right: 0,
    width: 224,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: colors.surface,
    shadowColor: "#173D33",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 8,
  },
  menuItem: {
    minHeight: 48,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  menuItemPressed: { backgroundColor: "#F3F5F4" },
  menuLabel: { color: colors.text, fontFamily: fonts.medium, fontSize: 12 },
  destructiveLabel: { color: colors.error },
  dialogOverlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    backgroundColor: "rgba(23, 61, 51, 0.32)",
  },
  dialogScrim: {
    ...StyleSheet.absoluteFillObject,
  },
  dialogCard: {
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
  dialogTitle: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 17,
    lineHeight: 23,
  },
  dialogMessage: {
    marginTop: 8,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 21,
  },
  dialogActions: {
    marginTop: 20,
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
  },
  dialogButton: {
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
  dialogPrimaryButton: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  dialogDestructiveButton: {
    borderColor: "#F2C6BD",
    backgroundColor: "#FCEAE6",
  },
  dialogButtonPressed: { opacity: 0.75 },
  dialogButtonLabel: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 12,
  },
  dialogPrimaryLabel: { color: colors.surface },
  dialogDestructiveLabel: { color: colors.error },
});
