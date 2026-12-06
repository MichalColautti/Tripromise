import { db } from "./firebase";
import {
  doc,
  setDoc,
  collection,
  serverTimestamp,
  updateDoc,
  query,
  where,
  getDocs,
} from "firebase/firestore";

const REVIEWS = "reviews";

export async function createReview(
  authorId,
  comment,
  rating,
  recipientId,
  tripId,
) {
  const reviewRef = doc(collection(db, REVIEWS));
  const review = {
    authorId,
    comment,
    rating,
    recipientId,
    tripId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(reviewRef, review);

  return reviewRef.id;
}

export async function updateReview(reviewId, comment, rating) {
  const reviewRef = doc(db, REVIEWS, reviewId);

  await updateDoc(reviewRef, {
    comment,
    rating,
    updatedAt: serverTimestamp(),
  });
}

export async function checkIfExistReview(authorId, recipientId, tripId) {
  const reviewsRef = collection(db, REVIEWS);

  const reviewsQuery = query(
    reviewsRef,
    where("recipientId", "==", recipientId),
    where("authorId", "==", authorId),
    where("tripId", "==", tripId),
  );
  const snapshot = await getDocs(reviewsQuery);

  if (snapshot.empty) {
    return null;
  }

  const review = snapshot.docs[0];

  return {
    id: review.id,
    comment: review.data().comment,
    rating: review.data().rating,
  };
}
