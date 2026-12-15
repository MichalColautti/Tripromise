import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";

import { db } from "./firebase";

const CHATS = "chats";
const MESSAGES = "messages";
const MESSAGE_LIMIT = 100;

export const MAX_MESSAGE_LENGTH = 2000;

function displayName(person) {
  return person.name?.trim() || person.email?.split("@")[0] || "Traveler";
}

function toDate(value) {
  return typeof value?.toDate === "function" ? value.toDate() : null;
}

function chatFromSnapshot(snapshot) {
  const data = snapshot.data({ serverTimestamps: "estimate" });
  return {
    id: snapshot.id,
    kind: data.kind,
    tripId: data.tripId ?? null,
    name: data.name ?? "",
    memberIds: data.memberIds ?? [],
    memberNames: data.memberNames ?? {},
    mutedBy: data.mutedBy ?? [],
    blockedBy: data.blockedBy ?? [],
    unreadCounts: data.unreadCounts ?? {},
    lastMessage: data.lastMessage
      ? {
          ...data.lastMessage,
          createdAt: toDate(data.lastMessage.createdAt),
        }
      : null,
  };
}

function messageFromSnapshot(snapshot) {
  const data = snapshot.data({ serverTimestamps: "estimate" });
  return {
    id: snapshot.id,
    senderId: data.senderId,
    senderName: data.senderName,
    text: data.text,
    createdAt: toDate(data.createdAt),
  };
}

function lastActivity(chat) {
  return chat.lastMessage?.createdAt?.getTime() ?? 0;
}

export function isChatBlocked(chat) {
  return (chat?.blockedBy?.length ?? 0) > 0;
}

export function getTripChatId(tripId) {
  return `trip_${tripId}`;
}

export function getDirectChatId(userId, otherUserId) {
  return [userId, otherUserId].sort().join("_");
}

export function isTripChatInSync(chat, trip) {
  return (
    Boolean(chat) &&
    chat.name === trip.name &&
    chat.memberIds.join("|") === trip.activeMemberIds.join("|")
  );
}

export function subscribeChats(userId, onChange, onError) {
  const chatsQuery = query(
    collection(db, CHATS),
    where("memberIds", "array-contains", userId),
  );
  return onSnapshot(
    chatsQuery,
    (snapshot) => {
      const chats = snapshot.docs
        .map(chatFromSnapshot)
        .sort((a, b) => lastActivity(b) - lastActivity(a));
      onChange(chats);
    },
    onError,
  );
}

export function subscribeChat(chatId, onChange, onError) {
  return onSnapshot(
    doc(db, CHATS, chatId),
    (snapshot) => onChange(snapshot.exists() ? chatFromSnapshot(snapshot) : null),
    onError,
  );
}

export function subscribeMessages(chatId, onChange, onError) {
  const messagesQuery = query(
    collection(db, CHATS, chatId, MESSAGES),
    orderBy("createdAt", "desc"),
    limit(MESSAGE_LIMIT),
  );
  return onSnapshot(
    messagesQuery,
    (snapshot) => onChange(snapshot.docs.map(messageFromSnapshot).reverse()),
    onError,
  );
}

export function tripChatData(trip) {
  return {
    kind: "trip",
    tripId: trip.id,
    name: trip.name,
    memberIds: trip.activeMemberIds,
  };
}

export async function syncTripChat(trip) {
  await setDoc(doc(db, CHATS, getTripChatId(trip.id)), tripChatData(trip), {
    merge: true,
  });
}

export async function ensureDirectChat(user, friend) {
  const chatId = getDirectChatId(user.id, friend.id);
  await setDoc(
    doc(db, CHATS, chatId),
    {
      kind: "direct",
      memberIds: [user.id, friend.id].sort(),
      memberNames: {
        [user.id]: displayName(user),
        [friend.id]: displayName(friend),
      },
    },
    { merge: true },
  );
  return chatId;
}

export async function sendMessage(chat, user, text) {
  const trimmed = text.trim();
  if (!trimmed) {
    return;
  }
  if (trimmed.length > MAX_MESSAGE_LENGTH) {
    throw new Error("Message is too long.");
  }
  if (isChatBlocked(chat)) {
    throw new Error("This conversation is blocked.");
  }

  const senderName = displayName(user);
  const chatRef = doc(db, CHATS, chat.id);
  const messageRef = doc(collection(chatRef, MESSAGES));
  const chatUpdate = {
    lastMessage: {
      text: trimmed,
      senderId: user.id,
      senderName,
      createdAt: serverTimestamp(),
    },
  };
  chat.memberIds
    .filter((memberId) => memberId !== user.id)
    .forEach((memberId) => {
      chatUpdate[`unreadCounts.${memberId}`] = increment(1);
    });

  const batch = writeBatch(db);
  batch.set(messageRef, {
    senderId: user.id,
    senderName,
    text: trimmed,
    createdAt: serverTimestamp(),
  });
  batch.update(chatRef, chatUpdate);
  await batch.commit();
}

export async function markChatRead(chatId, userId) {
  await updateDoc(doc(db, CHATS, chatId), {
    [`unreadCounts.${userId}`]: 0,
  });
}

export async function setChatMuted(chatId, userId, muted) {
  await updateDoc(doc(db, CHATS, chatId), {
    mutedBy: muted ? arrayUnion(userId) : arrayRemove(userId),
  });
}
