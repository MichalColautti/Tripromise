import { db } from "./firebase";
import {
  doc,
  getDoc,
  setDoc,
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";

const USER_PROFILES = "userProfiles";
const REVIEWS = "reviews";

export function subscribeToUserData(uid, callback, onError) {
  const userRef = doc(db, USER_PROFILES, uid);

  const unsubscribe = onSnapshot(
    userRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        callback(null);
        return;
      }

      callback(snapshot.data());
    },
    (error) => {
      console.error("Error listening to user data:", error);

      if (onError) {
        onError(error);
      }
    },
  );

  return unsubscribe;
}
export function subscribeToUserReviews(uid, callback, onError) {
  const reviewsRef = collection(db, REVIEWS);

  const reviewsQuery = query(
    reviewsRef,
    where("recipientId", "==", uid),
    orderBy("createdAt", "desc"),
  );

  const unsubscribe = onSnapshot(
    reviewsQuery,
    (snapshot) => {
      const reviews = snapshot.docs.map((review) => ({
        id: review.id,
        ...review.data(),
      }));

      callback(reviews);
    },
    (error) => {
      console.error("Error listening to user reviews:", error);

      if (onError) {
        onError(error);
      }
    },
  );

  return unsubscribe;
}

export async function syncUserProfile(user) {
  if (!user?.id) return;

  const name =
    user.name?.trim().slice(0, 80) || user.email?.split("@")[0] || "Traveler";
  const profileRef = doc(db, USER_PROFILES, user.id);
  const profileSnapshot = await getDoc(profileRef);
  const profileData = {
    uid: user.id,
    email: user.email,
    name,
    nameSearch: normalizeSearchText(name),
    updatedAt: serverTimestamp(),
  };

  if (!profileSnapshot.exists()) {
    profileData.createdAt = serverTimestamp();
    profileData.bio = "";
    profileData.location = "";
    profileData.photoURL = null;
    profileData.countries = [];
    profileData.tripsCount = 0;
  }

  await setDoc(profileRef, profileData, { merge: true });
}

function normalizeSearchText(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}
