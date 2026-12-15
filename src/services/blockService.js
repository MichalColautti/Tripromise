import {
  arrayUnion,
  doc,
  getDoc,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";

import { db } from "./firebase";

const CHATS = "chats";
const FRIEND_REQUESTS = "friendRequests";

// Blokada jest trwala: zamraza czat prywatny (historia zostaje widoczna
// dla obu stron) i konczy znajomosc, bez mozliwosci ponownego zaproszenia.
export async function blockUser(chatId, userId, blockedUserId) {
  if (!chatId || !userId || !blockedUserId || userId === blockedUserId) {
    throw new Error("Invalid block.");
  }

  const requestRefs = [
    doc(db, FRIEND_REQUESTS, `${userId}_${blockedUserId}`),
    doc(db, FRIEND_REQUESTS, `${blockedUserId}_${userId}`),
  ];
  const requestSnapshots = await Promise.all(requestRefs.map(getDoc));

  const batch = writeBatch(db);
  batch.update(doc(db, CHATS, chatId), { blockedBy: arrayUnion(userId) });
  const existing = requestSnapshots.filter((snapshot) => snapshot.exists());
  existing
    .filter((snapshot) => snapshot.data().status !== "blocked")
    .forEach((snapshot) => {
      batch.update(snapshot.ref, {
        status: "blocked",
        blockedBy: userId,
        updatedAt: serverTimestamp(),
      });
    });
  // np. po usunieciu ze znajomych nie ma juz zadnego zaproszenia:
  // zapisujemy blokade, zeby nie dalo sie zaprosic ponownie
  if (existing.length === 0) {
    batch.set(requestRefs[0], {
      fromUid: userId,
      toUid: blockedUserId,
      status: "blocked",
      blockedBy: userId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}
