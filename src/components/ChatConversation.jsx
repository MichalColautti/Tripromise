import { useEffect, useMemo, useRef, useState } from "react";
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
import ReportUserSheet from "./ReportUserSheet";
import { getFriendActions } from "./FriendActionsSheet";
import {
  BLOCK_USER_MESSAGE,
  REMOVE_FRIEND_MESSAGE,
} from "../constants/friendActions";
import { colors, fonts } from "../constants/theme";
import useAuth from "../hooks/useAuth";
import { useChat, useChatMessages } from "../hooks/useChats";
import {
  MAX_MESSAGE_LENGTH,
  isChatBlocked,
  markChatRead,
  sendMessage as sendChatMessage,
  setChatMuted,
} from "../services/chatService";
import { blockUser } from "../services/blockService";
import { removeFriend } from "../services/friendService";
import { reportUser } from "../services/reportService";
import { leaveTrip } from "../services/tripService";
import { formatMessageTime } from "../utils/dates";
import { useNavigation } from "@react-navigation/native";

function ChatMenu({
  chat,
  isMuted,
  isBlocked,
  isFriend,
  onMute,
  onClose,
  onLeave,
  onBlock,
  onRemoveFriend,
  onReport,
  onShowDialog,
}) {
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
        ...(chat.canLeave
          ? [
              {
                label: "Leave trip",
                icon: "exit-outline",
                action: "leave",
                destructive: true,
              },
            ]
          : []),
      ]
    : getFriendActions({ isFriend, isMuted, isBlocked, hasChat: true });

  const runAction = (action) => {
    onClose();
    if (action === "mute") {
      onMute();
      return;
    }
    if (action === "details") {
      navigation.navigate("TripDetails", { tripId: chat.tripId });
      return;
    }
    if (action === "participants") {
      onShowDialog({
        title: "Participants",
        participants: chat.participants || [],
      });
      return;
    }
    if (action === "profile") {
      navigation.navigate("UserProfile", {
        userId: chat.friendId,
      });
      return;
    }
    if (action === "leave") {
      onShowDialog({
        title: `Leave "${chat.name}"?`,
        message:
          "You'll lose access to this trip and its group chat. The organizer can invite you again later.",
        actions: [
          { label: "Cancel", variant: "secondary" },
          { label: "Leave trip", variant: "destructive", onPress: onLeave },
        ],
      });
      return;
    }
    if (action === "block") {
      onShowDialog({
        title: `Block ${chat.name}?`,
        message: BLOCK_USER_MESSAGE,
        actions: [
          { label: "Cancel", variant: "secondary" },
          { label: "Block", variant: "destructive", onPress: onBlock },
        ],
      });
      return;
    }
    if (action === "remove") {
      onShowDialog({
        title: `Remove ${chat.name}?`,
        message: REMOVE_FRIEND_MESSAGE,
        actions: [
          { label: "Cancel", variant: "secondary" },
          { label: "Remove", variant: "destructive", onPress: onRemoveFriend },
        ],
      });
      return;
    }
    if (action === "report") {
      onReport();
    }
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
  const showAvatar = !mine && kind === "trip";
  return (
    <View
      style={[
        styles.messageRow,
        mine ? styles.messageRowMine : styles.messageRowOther,
        message.startsGroup ? styles.groupStart : styles.groupContinue,
      ]}
    >
      {showAvatar && message.endsGroup ? (
        <Avatar name={message.sender} size={30} />
      ) : null}
      {showAvatar && !message.endsGroup ? (
        <View style={styles.avatarSpacer} />
      ) : null}
      <View
        style={[
          styles.messageColumn,
          mine ? styles.mineColumn : styles.otherColumn,
        ]}
      >
        {showAvatar && message.startsGroup ? (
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
        {message.endsGroup ? (
          <Text style={[styles.messageTime, mine && styles.ownMessageTime]}>
            {message.time}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const GROUP_WINDOW_MS = 5 * 60 * 1000;

function isSameGroup(first, second) {
  if (!first || !second || first.senderId !== second.senderId) {
    return false;
  }
  if (!first.createdAt || !second.createdAt) {
    return true;
  }
  return second.createdAt - first.createdAt <= GROUP_WINDOW_MS;
}

export default function ChatConversation({
  chat,
  isFriend,
  onBack,
  onLeftTrip,
}) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { user } = useAuth();
  const liveChat = useChat(chat.id);
  const {
    messages: storedMessages,
    isLoading,
    error,
  } = useChatMessages(chat.id);
  const [draft, setDraft] = useState("");
  const [menuVisible, setMenuVisible] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [reportVisible, setReportVisible] = useState(false);
  const userId = user?.id;
  const isMuted = Boolean(liveChat?.mutedBy.includes(userId));
  const isBlocked = isChatBlocked(liveChat);
  const isBlockedByMe = Boolean(liveChat?.blockedBy.includes(userId));
  const isFormerFriend =
    chat.kind !== "trip" && isFriend === false && !isBlocked;
  const isReadOnly = isBlocked || isFormerFriend;
  const unreadCount = liveChat?.unreadCounts[userId] ?? 0;
  const participantCount =
    chat.participantCount ?? liveChat?.memberIds.length ?? 0;
  const messages = useMemo(
    () =>
      storedMessages.map((message, index) => {
        return {
          id: message.id,
          text: message.text,
          sender: message.senderName,
          time: formatMessageTime(message.createdAt),
          mine: message.senderId === userId,
          startsGroup: !isSameGroup(storedMessages[index - 1], message),
          endsGroup: !isSameGroup(message, storedMessages[index + 1]),
        };
      }),
    [storedMessages, userId],
  );
  const statusText = error
    ? error
    : isLoading
      ? "Loading messages"
      : messages.length > 0
        ? "Recent messages"
        : "No messages yet";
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

  useEffect(() => {
    if (userId && unreadCount > 0) {
      markChatRead(chat.id, userId).catch(() => {});
    }
  }, [chat.id, userId, unreadCount]);

  const showFailure = (message) =>
    showDialog({ title: "Something went wrong", message });

  const sendMessage = () => {
    const text = draft.trim();
    if (!text || !liveChat || !user) return;
    setDraft("");
    sendChatMessage(liveChat, user, text).catch(() => {
      setDraft((current) => current || text);
      showFailure("Your message could not be sent. Try again.");
    });
  };

  const handleLeaveTrip = () => {
    if (!userId || !chat.tripId) return;
    leaveTrip(chat.tripId, userId)
      .then(() => (onLeftTrip ?? onBack)())
      .catch(() => showFailure("Could not leave the trip. Please try again."));
  };

  const toggleMuted = () => {
    if (!userId) return;
    setChatMuted(chat.id, userId, !isMuted).catch(() =>
      showFailure("Notification settings could not be updated."),
    );
  };

  const handleBlock = () => {
    if (!userId || !chat.friendId) return;
    blockUser(chat.id, userId, chat.friendId).catch(() =>
      showFailure("Could not block this user. Please try again."),
    );
  };

  const submitReport = async ({ reason, details, alsoBlock }) => {
    if (!userId || !chat.friendId) {
      throw new Error("Missing report data.");
    }
    await reportUser({
      reporterId: userId,
      reportedUserId: chat.friendId,
      chatId: chat.id,
      reason,
      details,
    });
    setReportVisible(false);
    if (alsoBlock) {
      await blockUser(chat.id, userId, chat.friendId).catch(() =>
        showFailure("Your report was sent, but we couldn't block this user."),
      );
    }
    showDialog({
      title: "Report sent",
      message: alsoBlock
        ? `Thanks for letting us know. ${chat.name} has been blocked.`
        : "Thanks for letting us know. We'll review this report.",
    });
  };

  const handleRemoveFriend = () => {
    if (!userId || !chat.friendId) return;
    removeFriend(userId, chat.friendId).catch(() =>
      showFailure("Could not remove this friend. Please try again."),
    );
  };

  const canSend = Boolean(draft.trim()) && Boolean(liveChat) && !isReadOnly;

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
              photoURL={chat.photoURL}
              size={42}
              onPress={
                isBlocked
                  ? undefined
                  : () =>
                      navigation.navigate("UserProfile", {
                        userId: chat.friendId,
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
                ? `${participantCount} participants`
                : "Tripromise friend"}
              {isMuted ? " · Muted" : ""}
              {isBlockedByMe ? " · Blocked" : ""}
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
            <Text style={styles.dayText}>{statusText}</Text>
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

        {isReadOnly ? (
          <View accessibilityRole="summary" style={styles.blockedNotice}>
            <Ionicons name="ban-outline" size={18} color={colors.textMuted} />
            <Text style={styles.blockedText}>
              {isFormerFriend
                ? `You're no longer friends with ${chat.name}. Send a friend request to keep chatting.`
                : isBlockedByMe
                  ? `You blocked ${chat.name}. This conversation is read-only.`
                  : "You can't reply to this conversation."}
            </Text>
          </View>
        ) : (
          <View style={styles.composer}>
            <TextInput
              accessibilityLabel="Message"
              maxLength={MAX_MESSAGE_LENGTH}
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
              accessibilityState={{ disabled: !canSend }}
              disabled={!canSend}
              onPress={sendMessage}
              style={[styles.sendButton, !canSend && styles.sendButtonDisabled]}
            >
              <Ionicons name="arrow-up" size={21} color={colors.surface} />
            </Pressable>
          </View>
        )}
      </KeyboardAvoidingView>
      {menuVisible ? (
        <ChatMenu
          chat={chat}
          isMuted={isMuted}
          isBlocked={isBlocked}
          isFriend={isFriend}
          onMute={toggleMuted}
          onClose={() => setMenuVisible(false)}
          onLeave={handleLeaveTrip}
          onBlock={handleBlock}
          onRemoveFriend={handleRemoveFriend}
          onReport={() => setReportVisible(true)}
          onShowDialog={showDialog}
        />
      ) : null}
      {isGroup ? null : (
        <ReportUserSheet
          visible={reportVisible}
          userName={chat.name}
          canBlock={!isBlocked}
          onClose={() => setReportVisible(false)}
          onSubmit={submitReport}
        />
      )}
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

              {dialog.participants ? (
                <View style={styles.participantsList}>
                  {dialog.participants.length > 0 ? (
                    dialog.participants.map((participant) => (
                      <Pressable
                        key={participant.id}
                        onPress={() => {
                          setDialog(null);
                          navigation.navigate("UserProfile", {
                            userId: participant.id,
                            showBackButton: true,
                          });
                        }}
                        style={styles.participantRow}
                      >
                        <Avatar
                          name={participant.name}
                          photoURL={participant.photoURL}
                          size={40}
                        />
                        <Text style={styles.participantName}>
                          {participant.name}
                        </Text>
                      </Pressable>
                    ))
                  ) : (
                    <Text style={styles.dialogMessage}>
                      No participants yet.
                    </Text>
                  )}
                </View>
              ) : (
                <Text style={styles.dialogMessage}>{dialog.message}</Text>
              )}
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
  messageList: { paddingBottom: 14 },
  groupStart: { marginTop: 15 },
  groupContinue: { marginTop: 3 },
  avatarSpacer: { width: 30 },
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
    alignItems: "center",
    gap: 9,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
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
  blockedNotice: {
    minHeight: 64,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  blockedText: {
    flex: 1,
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 17,
  },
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
  participantsList: {
    marginTop: 16,
    gap: 12,
  },
  participantRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  participantName: {
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  dialogPrimaryLabel: { color: colors.surface },
  dialogDestructiveLabel: { color: colors.error },
});
