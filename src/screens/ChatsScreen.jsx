import { useEffect, useMemo, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ChatConversation from "../components/ChatConversation";
import ConfirmDialog from "../components/ConfirmDialog";
import FriendActionsSheet from "../components/FriendActionsSheet";
import ReportUserSheet from "../components/ReportUserSheet";
import {
  BLOCK_USER_MESSAGE,
  REMOVE_FRIEND_MESSAGE,
} from "../constants/friendActions";
import BrandHeader from "../components/BrandHeader";
import { colors, fonts } from "../constants/theme";
import useAuth from "../hooks/useAuth";
import { useChats } from "../hooks/useChats";
import { useTrips } from "../hooks/useTrips";
import { blockUser } from "../services/blockService";
import {
  ensureDirectChat,
  getDirectChatId,
  getTripChatId,
  isChatBlocked,
  isTripChatInSync,
  setChatMuted,
  syncTripChat,
} from "../services/chatService";
import { reportUser } from "../services/reportService";
import {
  removeFriend,
  respondToFriendRequest as updateFriendRequest,
  searchUsers,
  sendFriendRequest as createFriendRequest,
  subscribeFriends,
  subscribeIncomingFriendRequests,
} from "../services/friendService";
import { canLeaveTrip } from "../services/tripService";
import { formatChatTime, formatDateRange } from "../utils/dates";
import { getInitials } from "../utils/text";

const tabs = ["Trips", "Friends"];

function getMessagePreview(chat, userId, showSender) {
  const message = chat?.lastMessage;
  if (!message) {
    return "No messages yet";
  }
  if (message.senderId === userId) {
    return `You: ${message.text}`;
  }
  return showSender ? `${message.senderName}: ${message.text}` : message.text;
}

function toTripChatItem(trip, chat, userId) {
  const participants = trip.members.filter((member) =>
    trip.activeMemberIds.includes(member.id),
  );
  const details = [
    trip.destination,
    formatDateRange(trip.startDate, trip.endDate),
  ]
    .filter(Boolean)
    .join(" · ");

  return {
    id: getTripChatId(trip.id),
    tripId: trip.id,
    canLeave: canLeaveTrip(trip, userId),
    name: trip.name,
    details: details || "Details are still being planned",
    participantCount: participants.length,
    participantNames: participants.map((member) => member.name),
    preview: getMessagePreview(chat, userId, true),
    time: formatChatTime(chat?.lastMessage?.createdAt),
    unread: chat?.unreadCounts[userId] ?? 0,
    lastActivity: chat?.lastMessage?.createdAt?.getTime() ?? trip.createdAt ?? 0,
  };
}

function toConversationItem(chat, friends, userId) {
  const friendId = chat.memberIds.find((memberId) => memberId !== userId);
  const friend = friends.find((item) => item.id === friendId);
  const name = friend?.name || chat.memberNames[friendId] || "Traveler";

  return {
    id: chat.id,
    friendId,
    name,
    initials: friend?.initials || getInitials(name),
    preview: chat.blockedBy.includes(userId)
      ? "You blocked this user"
      : getMessagePreview(chat, userId, false),
    time: formatChatTime(chat.lastMessage?.createdAt),
    unread: (chat.unreadCounts[userId] ?? 0) > 0,
  };
}

function TripChatCard({ chat, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.chatCard, pressed && styles.pressedCard]}
    >
      <View style={styles.groupIcon}>
        <Ionicons name="people-outline" size={23} color={colors.link} />
      </View>

      <View style={styles.chatContent}>
        <View style={styles.titleRow}>
          <Text numberOfLines={1} style={styles.chatName}>
            {chat.name}
          </Text>
          <Text style={styles.chatTime}>{chat.time}</Text>
        </View>
        <Text style={styles.chatDetails}>{chat.details}</Text>
        <View style={styles.previewRow}>
          <Text numberOfLines={1} style={styles.chatPreview}>
            {chat.preview}
          </Text>
          {chat.unread > 0 ? (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadCount}>{chat.unread}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

function FriendAvatar({ initials, large = false, request = false, onPress }) {
  const avatar = (
    <View
      style={[
        styles.friendAvatar,
        large && styles.suggestedAvatar,
        request && styles.requestAvatar,
      ]}
    >
      <Text
        style={[
          styles.friendInitials,
          large && styles.suggestedInitials,
          request && styles.requestInitials,
        ]}
      >
        {initials}
      </Text>
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="View profile"
        style={({ pressed }) => pressed && { opacity: 0.7 }}
      >
        {avatar}
      </Pressable>
    );
  }

  return avatar;
}
function MoreButton({ name, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Options for ${name}`}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [styles.moreButton, pressed && styles.pressedCard]}
    >
      <Ionicons name="ellipsis-vertical" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

function RecentConversationCard({ conversation, onPress, onMore }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.conversationCard,
        pressed && styles.pressedCard,
      ]}
    >
      <FriendAvatar initials={conversation.initials} />
      <View style={styles.conversationContent}>
        <View style={styles.conversationTitleRow}>
          <Text numberOfLines={1} style={styles.friendName}>
            {conversation.name}
          </Text>
          <Text style={styles.friendTime}>{conversation.time}</Text>
        </View>
        <View style={styles.conversationPreviewRow}>
          <Text numberOfLines={1} style={styles.friendPreview}>
            {conversation.preview}
          </Text>
          {conversation.unread ? <View style={styles.unreadDot} /> : null}
        </View>
      </View>
      <MoreButton name={conversation.name} onPress={onMore} />
    </Pressable>
  );
}

function OtherFriendCard({ friend, onPress, onProfilePress, onMore }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.otherFriendCard,
        pressed && styles.pressedCard,
      ]}
    >
      <FriendAvatar initials={friend.initials} onPress={onProfilePress} />

      <View style={styles.otherFriendContent}>
        <Text style={styles.friendName}>{friend.name}</Text>
        <Text style={styles.friendLocation}>{friend.location}</Text>
      </View>

      <View style={styles.messageButton}>
        <Ionicons name="chatbox-outline" size={20} color={colors.link} />
      </View>
      <MoreButton name={friend.name} onPress={onMore} />
    </Pressable>
  );
}

function SuggestedTravelerCard({
  traveler,
  isSending,
  onAddFriend,
  onViewRequest,
  onProfilePress,
}) {
  const isPending = traveler.requestStatus === "pending";
  const isAccepted = traveler.requestStatus === "accepted";
  const hasIncomingRequest = traveler.requestStatus === "incoming";
  const isDisabled = isSending || isPending || isAccepted;

  return (
    <View style={styles.suggestedCard}>
      <FriendAvatar
        initials={traveler.initials}
        large
        onPress={onProfilePress}
      />
      <View style={styles.suggestedContent}>
        <Text numberOfLines={1} style={styles.suggestedName}>
          {traveler.name}
        </Text>
        <Text numberOfLines={1} style={styles.suggestedLocation}>
          {traveler.location}
        </Text>
        <Text numberOfLines={1} style={styles.suggestedDetail}>
          {isPending && traveler.id !== "oliver"
            ? "Request sent just now"
            : traveler.detail}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: isDisabled }}
        disabled={isDisabled}
        onPress={() =>
          hasIncomingRequest ? onViewRequest() : onAddFriend(traveler.id)
        }
        style={[
          styles.addFriendAction,
          (isPending || isAccepted) && styles.pendingAction,
          isSending && styles.disabledAction,
        ]}
      >
        <Text
          style={[
            styles.addFriendActionLabel,
            (isPending || isAccepted) && styles.pendingLabel,
          ]}
        >
          {isSending
            ? "Sending"
            : isPending
              ? "Pending"
              : isAccepted
                ? "Friends"
                : hasIncomingRequest
                  ? "View request"
                  : "Add friend"}
        </Text>
      </Pressable>
    </View>
  );
}

function FriendRequestCard({ request, onAccept, onDecline, isBusy }) {
  return (
    <View style={styles.friendRequestCard}>
      <View style={styles.requestPersonRow}>
        <FriendAvatar initials={request.initials} request />
        <View style={styles.requestPersonInfo}>
          <Text style={styles.requestName}>{request.name}</Text>
          <Text style={styles.requestLocation}>{request.location}</Text>
        </View>
      </View>

      <Text style={styles.requestDetails}>{request.detail}</Text>

      <View style={styles.requestActions}>
        <Pressable
          accessibilityRole="button"
          disabled={isBusy}
          onPress={() => onAccept(request.id)}
          style={[styles.acceptButton, isBusy && styles.disabledAction]}
        >
          <Text style={styles.acceptButtonLabel}>Accept</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={isBusy}
          onPress={() => onDecline(request.id)}
          style={[styles.declineButton, isBusy && styles.disabledAction]}
        >
          <Text style={styles.declineButtonLabel}>Decline</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function ChatsScreen({ navigation, route }) {
  const { user } = useAuth();
  const params = route?.params;
  const openChatId = params?.openChatId;
  const [returnToTripId, setReturnToTripId] = useState(null);
  const [activeTab, setActiveTab] = useState("Trips");
  const [currentView, setCurrentView] = useState("chats");
  const [selectedChat, setSelectedChat] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [travelerResults, setTravelerResults] = useState([]);
  const [friendRequests, setFriendRequests] = useState([]);
  const [friends, setFriends] = useState([]);
  const [friendsLoaded, setFriendsLoaded] = useState(false);
  const [friendMenu, setFriendMenu] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [reportTarget, setReportTarget] = useState(null);
  const [sendingIds, setSendingIds] = useState([]);
  const [respondingIds, setRespondingIds] = useState([]);
  const [isLoadingTravelers, setIsLoadingTravelers] = useState(false);
  const [friendRequestsLoaded, setFriendRequestsLoaded] = useState(false);
  const [relationshipError, setRelationshipError] = useState("");
  const [searchError, setSearchError] = useState("");
  const trips = useTrips();
  const { chats, isLoaded: chatsLoaded } = useChats();
  const [chatError, setChatError] = useState("");
  const userId = user?.id;

  const tripChats = useMemo(() => {
    const chatsById = new Map(chats.map((chat) => [chat.id, chat]));
    return trips
      .map((trip) =>
        toTripChatItem(trip, chatsById.get(getTripChatId(trip.id)), userId),
      )
      .sort((a, b) => b.lastActivity - a.lastActivity);
  }, [trips, chats, userId]);

  const recentConversations = useMemo(
    () =>
      chats
        .filter((chat) => chat.kind === "direct" && chat.lastMessage)
        .map((chat) => toConversationItem(chat, friends, userId)),
    [chats, friends, userId],
  );

  const otherFriends = useMemo(() => {
    const recentIds = new Set(
      recentConversations.map((conversation) => conversation.friendId),
    );
    return friends.filter((friend) => !recentIds.has(friend.id));
  }, [friends, recentConversations]);

  const friendIds = useMemo(
    () => new Set(friends.map((friend) => friend.id)),
    [friends],
  );

  const openFriendMenu = (friendId, name) => {
    const chatId = getDirectChatId(userId, friendId);
    const chat = chats.find((item) => item.id === chatId);
    setFriendMenu({
      friendId,
      name,
      chatId: chat ? chatId : null,
      hasChat: Boolean(chat),
      isFriend: friendIds.has(friendId),
      isMuted: Boolean(chat?.mutedBy.includes(userId)),
      isBlocked: isChatBlocked(chat),
    });
  };

  // Modal na iOS nie otworzy sie, dopoki poprzedni sie nie zamknie.
  const afterSheetClosed = (callback) => setTimeout(callback, 350);

  const ensureChatId = async (target) => {
    if (target.chatId) return target.chatId;
    if (!target.isFriend) throw new Error("No chat with this user.");
    return ensureDirectChat(user, { id: target.friendId, name: target.name });
  };

  const showActionError = (message) => () => setChatError(message);

  const runFriendAction = (action) => {
    const target = friendMenu;
    setFriendMenu(null);
    if (!target || !userId) return;
    setChatError("");

    if (action === "profile") {
      navigation.navigate("UserProfile", { userId: target.friendId });
      return;
    }
    if (action === "mute") {
      setChatMuted(target.chatId, userId, !target.isMuted).catch(
        showActionError("Notification settings could not be updated."),
      );
      return;
    }
    if (action === "remove") {
      afterSheetClosed(() =>
        setConfirmState({
          title: `Remove ${target.name}?`,
          message: REMOVE_FRIEND_MESSAGE,
          confirmLabel: "Remove",
          onConfirm: () =>
            removeFriend(userId, target.friendId).catch(
              showActionError("We couldn’t remove this friend. Please try again."),
            ),
        }),
      );
      return;
    }
    if (action === "block") {
      afterSheetClosed(() =>
        setConfirmState({
          title: `Block ${target.name}?`,
          message: BLOCK_USER_MESSAGE,
          confirmLabel: "Block",
          onConfirm: () =>
            ensureChatId(target)
              .then((chatId) => blockUser(chatId, userId, target.friendId))
              .catch(
                showActionError("Could not block this user. Please try again."),
              ),
        }),
      );
      return;
    }
    if (action === "report") {
      afterSheetClosed(() => setReportTarget(target));
    }
  };

  const submitFriendReport = async ({ reason, details, alsoBlock }) => {
    const target = reportTarget;
    const chatId = await ensureChatId(target);
    await reportUser({
      reporterId: userId,
      reportedUserId: target.friendId,
      chatId,
      reason,
      details,
    });
    setReportTarget(null);
    if (alsoBlock) {
      await blockUser(chatId, userId, target.friendId).catch(
        showActionError("Your report was sent, but we couldn't block this user."),
      );
    }
    afterSheetClosed(() =>
      setConfirmState({
        title: "Report sent",
        message: alsoBlock
          ? `Thanks for letting us know. ${target.name} has been blocked.`
          : "Thanks for letting us know. We'll review this report.",
      }),
    );
  };

  const confirmFriendAction = () => {
    const current = confirmState;
    setConfirmState(null);
    current?.onConfirm?.();
  };

  const activeChat =
    selectedChat?.kind === "trip"
      ? {
          ...selectedChat,
          ...tripChats.find((chat) => chat.id === selectedChat.id),
        }
      : selectedChat;

  useEffect(() => {
    if (!chatsLoaded) {
      return;
    }
    const chatsById = new Map(chats.map((chat) => [chat.id, chat]));
    trips
      .filter(
        (trip) => !isTripChatInSync(chatsById.get(getTripChatId(trip.id)), trip),
      )
      .forEach((trip) => {
        syncTripChat(trip).catch(() => {});
      });
  }, [trips, chats, chatsLoaded]);

  const openSubview = (view) => {
    setCurrentView(view);
    navigation.setParams({ hideTabBar: true });
  };

  const openChat = (chat, kind, fromTripId = null) => {
    setReturnToTripId(fromTripId);
    setSelectedChat({ ...chat, kind });
    setCurrentView("chat");
    navigation.setParams({ hideTabBar: true });
  };

  const openFriendChat = async (friend) => {
    setChatError("");
    try {
      const chatId = await ensureDirectChat(user, friend);
      openChat(
        {
          id: chatId,
          friendId: friend.id,
          name: friend.name,
          initials: friend.initials,
        },
        "friend",
      );
    } catch {
      setChatError("We couldn’t open this chat. Please try again.");
    }
  };

  const returnToChats = () => {
    setCurrentView("chats");
    setSelectedChat(null);
    navigation.setParams({ hideTabBar: false });
  };

  const leaveChat = () => {
    const tripId = returnToTripId;
    returnToChats();
    if (tripId) {
      setReturnToTripId(null);
      navigation.navigate("TripDetails", { tripId });
    }
  };

  useEffect(() => {
    if (!openChatId) {
      return;
    }
    const item = tripChats.find((chat) => chat.id === openChatId);
    if (!item) {
      return;
    }
    openChat(item, "trip", params?.returnToTripId ?? item.tripId);
    navigation.setParams({ openChatId: undefined, returnToTripId: undefined });
  }, [openChatId, tripChats]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      navigation.setParams({
        hideTabBar: currentView !== "chats",
      });
    });

    return unsubscribe;
  }, [navigation, currentView]);

  useEffect(() => {
    if (!user?.id) {
      setFriendRequests([]);
      setFriends([]);
      setFriendsLoaded(false);
      setFriendRequestsLoaded(false);
      return undefined;
    }

    setFriendRequestsLoaded(false);
    setRelationshipError("");

    const handleRelationshipError = (error) => {
      console.error("Failed to load friend data:", error);
      setRelationshipError("We couldn’t load friend data. Please try again.");
      setFriendRequestsLoaded(true);
    };

    const unsubscribeRequests = subscribeIncomingFriendRequests(
      user.id,
      (requests) => {
        setFriendRequests(requests);
        setFriendRequestsLoaded(true);
      },
      handleRelationshipError,
    );
    const unsubscribeFriends = subscribeFriends(
      user.id,
      (nextFriends) => {
        setFriends(nextFriends);
        setFriendsLoaded(true);
      },
      handleRelationshipError,
    );

    return () => {
      unsubscribeRequests();
      unsubscribeFriends();
    };
  }, [user?.id]);

  useEffect(() => {
    if (currentView !== "addFriends" || !user?.id) return undefined;

    let isActive = true;
    const timeout = setTimeout(
      async () => {
        setSearchError("");
        setIsLoadingTravelers(true);
        try {
          const results = await searchUsers(user.id, searchQuery);
          if (isActive) setTravelerResults(results);
        } catch {
          if (isActive) {
            setTravelerResults([]);
            setSearchError("Couldn’t load travelers. Please try again.");
          }
        } finally {
          if (isActive) setIsLoadingTravelers(false);
        }
      },
      searchQuery.trim() ? 300 : 0,
    );

    return () => {
      isActive = false;
      clearTimeout(timeout);
    };
  }, [currentView, searchQuery, user?.id]);

  const sendFriendRequest = async (travelerId) => {
    if (!user?.id) return;

    setSendingIds((currentIds) => [...currentIds, travelerId]);
    setSearchError("");
    try {
      const requestStatus = await createFriendRequest(user.id, travelerId);
      setTravelerResults((currentResults) =>
        currentResults.map((traveler) =>
          traveler.id === travelerId
            ? { ...traveler, requestStatus }
            : traveler,
        ),
      );
    } catch {
      setSearchError("Couldn’t send the friend request. Please try again.");
    } finally {
      setSendingIds((currentIds) =>
        currentIds.filter((id) => id !== travelerId),
      );
    }
  };

  const respondToFriendRequest = async (requestId, accepted) => {
    setRespondingIds((currentIds) => [...currentIds, requestId]);
    setRelationshipError("");
    try {
      await updateFriendRequest(requestId, accepted ? "accepted" : "declined");
    } catch {
      setRelationshipError("Couldn’t update this request. Please try again.");
    } finally {
      setRespondingIds((currentIds) =>
        currentIds.filter((id) => id !== requestId),
      );
    }
  };

  return (
    <SafeAreaView
      edges={
        currentView === "chats" || currentView === "chat"
          ? ["top"]
          : ["top", "bottom"]
      }
      style={styles.safeArea}
    >
      {currentView !== "chat" ? (
        <BrandHeader
          showMenu={
            currentView !== "friendRequests" && currentView !== "addFriends"
          }
        />
      ) : null}

      {currentView === "chat" ? (
        activeChat ? (
          <ChatConversation
            key={activeChat.id}
            chat={activeChat}
            isFriend={
              activeChat.kind === "trip" || !friendsLoaded
                ? undefined
                : friendIds.has(activeChat.friendId)
            }
            onBack={leaveChat}
            onLeftTrip={() => {
              setReturnToTripId(null);
              returnToChats();
            }}
          />
        ) : null
      ) : currentView === "addFriends" ? (
        <>
          <View style={styles.addFriendsHeader}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back to friends"
              onPress={returnToChats}
              style={styles.backButton}
            >
              <Ionicons name="chevron-back" size={22} color={colors.text} />
            </Pressable>
            <Text style={styles.addFriendsHeading}>Add friends</Text>
          </View>

          <Text style={styles.addFriendsSubtitle}>
            Find Tripromise travelers by name.
          </Text>

          <View style={styles.searchBox}>
            <Ionicons
              name="search-outline"
              size={22}
              color={colors.textMuted}
            />
            <TextInput
              accessibilityLabel="Search by name"
              autoCorrect={false}
              onChangeText={setSearchQuery}
              placeholder="Search by name"
              placeholderTextColor={colors.textMuted}
              returnKeyType="search"
              style={styles.searchInput}
              value={searchQuery}
            />
          </View>

          <ScrollView
            style={styles.suggestedList}
            contentContainerStyle={styles.suggestedListContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.suggestedSectionTitle}>
              Travelers on Tripromise
            </Text>
            <Text style={styles.suggestedSectionSubtitle}>
              Registered users
            </Text>
            {searchError ? (
              <Text style={styles.searchError}>{searchError}</Text>
            ) : null}
            <View style={styles.suggestedCards}>
              {isLoadingTravelers ? (
                <Text style={styles.noSuggestions}>Loading travelers…</Text>
              ) : searchError ? null : travelerResults.length > 0 ? (
                travelerResults.map((traveler) => (
                  <SuggestedTravelerCard
                    key={traveler.id}
                    traveler={traveler}
                    isSending={sendingIds.includes(traveler.id)}
                    onAddFriend={sendFriendRequest}
                    onViewRequest={() => openSubview("friendRequests")}
                    onProfilePress={() =>
                      navigation.navigate("UserProfile", {
                        userId: traveler.id,
                      })
                    }
                  />
                ))
              ) : (
                <Text style={styles.noSuggestions}>
                  No travelers found. Try another name.
                </Text>
              )}
            </View>
          </ScrollView>
        </>
      ) : currentView === "friendRequests" ? (
        <>
          <View style={styles.addFriendsHeader}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back to friends"
              onPress={returnToChats}
              style={styles.backButton}
            >
              <Ionicons name="chevron-back" size={22} color={colors.text} />
            </Pressable>
            <Text style={styles.addFriendsHeading}>Friend requests</Text>
          </View>

          <Text style={styles.addFriendsSubtitle}>
            {!friendRequestsLoaded
              ? "Loading requests…"
              : friendRequests.length === 0
                ? "You’re all caught up."
                : `${friendRequests.length} ${friendRequests.length === 1 ? "traveler would" : "travelers would"} like to connect with you.`}
          </Text>

          <ScrollView
            style={styles.requestList}
            contentContainerStyle={styles.requestListContent}
            showsVerticalScrollIndicator={false}
          >
            {relationshipError ? (
              <Text style={styles.relationshipError}>{relationshipError}</Text>
            ) : !friendRequestsLoaded ? (
              <Text style={styles.noSuggestions}>Loading requests…</Text>
            ) : friendRequests.length > 0 ? (
              <>
                <View style={styles.requestCards}>
                  {friendRequests.map((request) => (
                    <FriendRequestCard
                      key={request.id}
                      request={request}
                      onAccept={(id) => respondToFriendRequest(id, true)}
                      onDecline={(id) => respondToFriendRequest(id, false)}
                      isBusy={respondingIds.includes(request.id)}
                    />
                  ))}
                </View>
                <Text style={styles.requestFooter}>
                  Accept requests to share plans and messages with your new
                  travel friends.
                </Text>
              </>
            ) : (
              <View style={styles.emptyRequests}>
                <View style={styles.emptyRequestsIcon}>
                  <Ionicons
                    name="people-outline"
                    size={24}
                    color={colors.link}
                  />
                </View>
                <Text style={styles.emptyRequestsTitle}>No new requests</Text>
              </View>
            )}
          </ScrollView>
        </>
      ) : (
        <>
          <View style={styles.screenHeading}>
            <Text style={styles.heading}>Chats</Text>
          </View>

          <View style={styles.tabs} accessibilityRole="tablist">
            {tabs.map((tab) => {
              const selected = activeTab === tab;
              return (
                <Pressable
                  key={tab}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  onPress={() => setActiveTab(tab)}
                  style={[styles.tab, selected && styles.selectedTab]}
                >
                  <Text
                    style={[
                      styles.tabLabel,
                      selected && styles.selectedTabLabel,
                    ]}
                  >
                    {tab}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          >
            {activeTab === "Trips" ? (
              <>
                <Text style={styles.sectionLabel}>Trip groups</Text>
                <View style={styles.chatList}>
                  {tripChats.length > 0 ? (
                    tripChats.map((chat) => (
                      <TripChatCard
                        key={chat.id}
                        chat={chat}
                        onPress={() => openChat(chat, "trip")}
                      />
                    ))
                  ) : (
                    <Text style={styles.emptyFriends}>
                      No trip chats yet. Create or join a trip to start one.
                    </Text>
                  )}
                </View>
                <View style={styles.infoBanner}>
                  <Text style={styles.infoText}>
                    Group chats appear automatically when travelers join a trip.
                  </Text>
                </View>
              </>
            ) : (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Friend requests, ${friendRequests.length} waiting`}
                  onPress={() => openSubview("friendRequests")}
                  style={styles.requestsBanner}
                >
                  <View style={styles.requestsIcon}>
                    <Ionicons
                      name="person-add-outline"
                      size={20}
                      color={colors.link}
                    />
                  </View>
                  <View style={styles.requestsContent}>
                    <Text style={styles.requestsTitle}>Friend requests</Text>
                    <Text style={styles.requestsSubtitle}>
                      {friendRequestsLoaded
                        ? `${friendRequests.length} waiting for you`
                        : "Loading requests"}
                    </Text>
                  </View>
                  <View style={styles.requestCount}>
                    <Text style={styles.requestCountText}>
                      {friendRequests.length}
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={colors.link}
                  />
                </Pressable>

                <View style={styles.friendsSection}>
                  <View style={styles.sectionTitleRow}>
                    <Text style={styles.friendsSectionTitle}>
                      Recent conversations
                    </Text>
                    <Text style={styles.seeAll}>See all</Text>
                  </View>
                  <View style={styles.friendsList}>
                    {recentConversations.length > 0 ? (
                      recentConversations.map((conversation) => (
                        <RecentConversationCard
                          key={conversation.id}
                          conversation={conversation}
                          onPress={() => openChat(conversation, "friend")}
                          onMore={() =>
                            openFriendMenu(
                              conversation.friendId,
                              conversation.name,
                            )
                          }
                        />
                      ))
                    ) : (
                      <Text style={styles.emptyFriends}>
                        No conversations yet. Message a friend to start one.
                      </Text>
                    )}
                  </View>
                </View>

                <View style={styles.friendsSection}>
                  <Text
                    style={[
                      styles.friendsSectionTitle,
                      styles.otherFriendsTitle,
                    ]}
                  >
                    Other friends
                  </Text>
                  {chatError ? (
                    <Text style={styles.relationshipError}>{chatError}</Text>
                  ) : null}
                  <View style={styles.friendsList}>
                    {friends.length === 0 ? (
                      <Text style={styles.emptyFriends}>
                        No friends yet. Find a traveler to connect with.
                      </Text>
                    ) : otherFriends.length > 0 ? (
                      otherFriends.map((friend) => (
                        <OtherFriendCard
                          key={friend.id}
                          friend={friend}
                          onPress={() => openFriendChat(friend)}
                          onMore={() => openFriendMenu(friend.id, friend.name)}
                          onProfilePress={() =>
                            navigation.navigate("UserProfile", {
                              userId: friend.id,
                            })
                          }
                        />
                      ))
                    ) : (
                      <Text style={styles.emptyFriends}>
                        You’re already chatting with all your friends.
                      </Text>
                    )}
                  </View>
                </View>

                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setSearchQuery("");
                    openSubview("addFriends");
                  }}
                  style={styles.addFriendsButton}
                >
                  <Ionicons
                    name="person-add-outline"
                    size={20}
                    color={colors.surface}
                  />
                  <Text style={styles.addFriendsLabel}>Add friends</Text>
                </Pressable>
              </>
            )}
          </ScrollView>
        </>
      )}
      <FriendActionsSheet
        target={friendMenu}
        onClose={() => setFriendMenu(null)}
        onAction={runFriendAction}
      />
      <ReportUserSheet
        visible={Boolean(reportTarget)}
        userName={reportTarget?.name ?? ""}
        canBlock={!reportTarget?.isBlocked}
        onClose={() => setReportTarget(null)}
        onSubmit={submitFriendReport}
      />
      <ConfirmDialog
        visible={Boolean(confirmState)}
        title={confirmState?.title ?? ""}
        message={confirmState?.message}
        confirmLabel={confirmState?.confirmLabel}
        onConfirm={confirmState?.onConfirm ? confirmFriendAction : undefined}
        onCancel={() => setConfirmState(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  brandHeader: {
    alignItems: "center",
    justifyContent: "center",
    height: 42,
  },
  brand: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 24,
    letterSpacing: -0.4,
  },
  pressedCard: {
    opacity: 0.78,
  },
  addFriendsHeader: {
    height: 42,
    marginTop: 15,
    marginHorizontal: 24,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: colors.surface,
    shadowColor: "#173D33",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1,
  },
  addFriendsHeading: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.4,
  },
  addFriendsSubtitle: {
    marginTop: 8,
    marginHorizontal: 24,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  searchBox: {
    height: 56,
    marginTop: 16,
    marginHorizontal: 24,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    paddingVertical: 0,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  suggestedList: {
    flex: 1,
    marginTop: 24,
  },
  suggestedListContent: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  suggestedSectionTitle: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 16,
    lineHeight: 20,
  },
  suggestedSectionSubtitle: {
    marginTop: 2,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 16,
  },
  suggestedCards: {
    marginTop: 12,
    gap: 10,
  },
  suggestedCard: {
    minHeight: 86,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    backgroundColor: colors.surface,
    shadowColor: "#173D33",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.045,
    shadowRadius: 8,
    elevation: 2,
  },
  suggestedAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  suggestedInitials: {
    fontSize: 12,
  },
  suggestedContent: {
    flex: 1,
    minWidth: 0,
    marginLeft: 12,
    marginRight: 10,
  },
  suggestedName: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 14,
    lineHeight: 19,
  },
  suggestedLocation: {
    marginTop: 1,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 17,
  },
  suggestedDetail: {
    marginTop: 1,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 15,
  },
  addFriendAction: {
    minWidth: 82,
    height: 36,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 18,
    backgroundColor: "#E8F1EE",
  },
  addFriendActionLabel: {
    color: colors.link,
    fontFamily: fonts.semiBold,
    fontSize: 10,
  },
  pendingAction: {
    backgroundColor: "#F0F4F2",
  },
  pendingLabel: {
    color: colors.textMuted,
  },
  noSuggestions: {
    paddingVertical: 20,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
  searchError: {
    marginTop: 10,
    color: colors.error,
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 17,
  },
  relationshipError: {
    paddingVertical: 20,
    color: colors.error,
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 17,
    textAlign: "center",
  },
  emptyFriends: {
    paddingVertical: 10,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 18,
  },
  disabledAction: {
    opacity: 0.6,
  },
  screenHeading: {
    marginTop: 20,
    marginBottom: 10,
    paddingHorizontal: 24,
  },
  heading: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.6,
  },
  tabs: {
    height: 44,
    marginHorizontal: 24,
    padding: 3,
    borderRadius: 15,
    flexDirection: "row",
    backgroundColor: "#E8F1EE",
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
  },
  selectedTab: {
    backgroundColor: colors.surface,
    shadowColor: "#173D33",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  tabLabel: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  selectedTabLabel: {
    color: colors.text,
    fontFamily: fonts.semiBold,
  },
  list: {
    flex: 1,
    marginTop: 13,
  },
  listContent: {
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  sectionLabel: {
    marginBottom: 10,
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  chatList: {
    gap: 10,
  },
  chatCard: {
    minHeight: 116,
    paddingHorizontal: 16,
    paddingVertical: 15,
    flexDirection: "row",
    alignItems: "flex-start",
    borderRadius: 17,
    backgroundColor: colors.surface,
    shadowColor: "#173D33",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.045,
    shadowRadius: 8,
    elevation: 2,
  },
  groupIcon: {
    width: 48,
    height: 48,
    marginTop: 3,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
    backgroundColor: "#D9EEE8",
  },
  chatContent: {
    flex: 1,
    minWidth: 0,
    marginLeft: 14,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  chatName: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 15,
    lineHeight: 20,
  },
  chatTime: {
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 10,
    lineHeight: 16,
  },
  chatDetails: {
    marginTop: 3,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 17,
  },
  previewRow: {
    minHeight: 21,
    marginTop: 5,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  chatPreview: {
    flex: 1,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 18,
  },
  unreadBadge: {
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: colors.link,
  },
  unreadCount: {
    color: colors.surface,
    fontFamily: fonts.semiBold,
    fontSize: 10,
    lineHeight: 13,
  },
  infoBanner: {
    minHeight: 38,
    marginTop: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: "#E7F2EE",
  },
  infoText: {
    color: colors.link,
    fontFamily: fonts.medium,
    fontSize: 10,
    lineHeight: 16,
  },
  requestsBanner: {
    minHeight: 62,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    backgroundColor: "#E8F1EE",
  },
  requestList: {
    flex: 1,
    marginTop: 34,
  },
  requestListContent: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  requestCards: {
    gap: 14,
  },
  friendRequestCard: {
    minHeight: 160,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: colors.surface,
    shadowColor: "#173D33",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.045,
    shadowRadius: 8,
    elevation: 2,
  },
  requestPersonRow: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  requestAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  requestInitials: {
    fontSize: 13,
  },
  requestPersonInfo: {
    flex: 1,
  },
  requestName: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 15,
    lineHeight: 20,
  },
  requestLocation: {
    marginTop: 1,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 17,
  },
  requestDetails: {
    marginTop: 10,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 17,
  },
  requestActions: {
    marginTop: 12,
    flexDirection: "row",
    gap: 12,
  },
  acceptButton: {
    flex: 1,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  acceptButtonLabel: {
    color: colors.surface,
    fontFamily: fonts.semiBold,
    fontSize: 13,
  },
  declineButton: {
    flex: 1,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  declineButtonLabel: {
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  requestFooter: {
    marginTop: 24,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 17,
  },
  emptyRequests: {
    minHeight: 220,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  emptyRequestsIcon: {
    width: 52,
    height: 52,
    marginBottom: 12,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 26,
    backgroundColor: "#D9EEE8",
  },
  emptyRequestsTitle: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 15,
  },
  requestsIcon: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
    backgroundColor: "#D9EEE8",
  },
  requestsContent: {
    flex: 1,
    marginLeft: 10,
  },
  requestsTitle: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 15,
    lineHeight: 20,
  },
  requestsSubtitle: {
    marginTop: 1,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 16,
  },
  requestCount: {
    width: 24,
    height: 24,
    marginRight: 10,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: colors.link,
  },
  requestCountText: {
    color: colors.surface,
    fontFamily: fonts.semiBold,
    fontSize: 11,
    lineHeight: 15,
  },
  friendsSection: {
    marginTop: 18,
  },
  sectionTitleRow: {
    minHeight: 20,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  friendsSectionTitle: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 16,
    lineHeight: 20,
  },
  otherFriendsTitle: {
    marginBottom: 8,
  },
  seeAll: {
    color: colors.link,
    fontFamily: fonts.semiBold,
    fontSize: 12,
  },
  friendsList: {
    gap: 8,
  },
  conversationCard: {
    minHeight: 60,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    backgroundColor: colors.surface,
    shadowColor: "#173D33",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  friendAvatar: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
    backgroundColor: "#D9EEE8",
  },
  friendInitials: {
    color: colors.link,
    fontFamily: fonts.semiBold,
    fontSize: 11,
  },
  conversationContent: {
    flex: 1,
    minWidth: 0,
    marginLeft: 12,
  },
  conversationTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  friendName: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 14,
    lineHeight: 19,
  },
  friendTime: {
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 10,
    lineHeight: 15,
  },
  conversationPreviewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  friendPreview: {
    flex: 1,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 17,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  otherFriendCard: {
    minHeight: 58,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    backgroundColor: colors.surface,
    shadowColor: "#173D33",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  otherFriendContent: {
    flex: 1,
    marginLeft: 12,
  },
  friendLocation: {
    marginTop: 1,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 15,
  },
  moreButton: {
    width: 32,
    height: 40,
    marginLeft: 4,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
  },
  messageButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
    backgroundColor: "#E8F1EE",
  },
  addFriendsButton: {
    minHeight: 53,
    marginTop: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  addFriendsLabel: {
    color: colors.surface,
    fontFamily: fonts.semiBold,
    fontSize: 14,
  },
});
