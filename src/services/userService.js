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
  updateDoc,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import * as FileSystem from "expo-file-system/legacy";
import { Platform } from "react-native";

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
    async (snapshot) => {
      try {
        const reviews = snapshot.docs.map((review) => ({
          id: review.id,
          ...review.data(),
        }));

        const authorIds = [
          ...new Set(reviews.map((review) => review.authorId).filter(Boolean)),
        ];

        const profiles = await Promise.all(
          authorIds.map(async (authorId) => {
            const profileRef = doc(db, "userProfiles", authorId);
            const profileSnap = await getDoc(profileRef);

            return profileSnap.exists()
              ? { uid: authorId, ...profileSnap.data() }
              : null;
          }),
        );

        const profilesById = Object.fromEntries(
          profiles.filter(Boolean).map((profile) => [profile.uid, profile]),
        );

        const reviewsWithAuthors = reviews.map((review) => ({
          ...review,
          authorPhotoURL: profilesById[review.authorId]?.photoURL ?? null,
          authorName: profilesById[review.authorId]?.name ?? "Traveler",
          authorId: review.authorId ?? "Traveler",
        }));
        callback(reviewsWithAuthors);
      } catch (error) {
        console.error("Error fetching review authors:", error);
        onError?.(error);
      }
    },
    (error) => {
      console.error("Error listening to user reviews:", error);
      onError?.(error);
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
    profileData.location = {
      country: "",
      city: "",
    };
    profileData.email = "";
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

export async function uploadProfilePhoto(uid, imageUri) {
  const cloudName = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  const url = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;
  const folder = `tripromise/profiles/${uid}`;

  // WEB: standardowy FormData + Blob
  if (Platform.OS === "web") {
    const blob = await (await fetch(imageUri)).blob();

    const formData = new FormData();
    formData.append("file", blob, "avatar.jpg");
    formData.append("upload_preset", uploadPreset);
    formData.append("folder", folder);

    const response = await fetch(url, { method: "POST", body: formData });
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error?.message || "Photo upload failed");
    }
    return result.secure_url;
  }

  // ANDROID / iOS: natywny upload
  const result = await FileSystem.uploadAsync(url, imageUri, {
    httpMethod: "POST",
    uploadType: FileSystem.FileSystemUploadType.MULTIPART,
    fieldName: "file",
    mimeType: "image/jpeg",
    parameters: {
      upload_preset: uploadPreset,
      folder,
    },
  });

  const data = JSON.parse(result.body);

  if (result.status < 200 || result.status >= 300) {
    throw new Error(data.error?.message || "Photo upload failed");
  }
  return data.secure_url;
}

export async function updateUserProfile(uid, profileData) {
  const profileRef = doc(db, USER_PROFILES, uid);

  await updateDoc(profileRef, {
    name: profileData.name,
    nameSearch: normalizeSearchText(profileData.name),
    bio: profileData.bio,
    location: {
      city: profileData.city,
      country: profileData.country,
    },
    photoURL: profileData.photoURL,
    updatedAt: serverTimestamp(),
  });
}
