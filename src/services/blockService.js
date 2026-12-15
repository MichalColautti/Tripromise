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
  requestSnapshots
    .filter(
      (snapshot) => snapshot.exists() && snapshot.data().status !== "blocked",
    )
    .forEach((snapshot) => {
      batch.update(snapshot.ref, {
        status: "blocked",
        blockedBy: userId,
        updatedAt: serverTimestamp(),
      });
    });
  await batch.commit();
}
