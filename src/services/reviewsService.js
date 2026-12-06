import { db } from "./firebase";
import {
  doc,
  setDoc,
  collection,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";

const REVIEWS = "reviews";

export async function createReview(
  authorId,
  comment,
  rating,
  recipientId,
  tripId,
) {
  console.log(authorId);
  console.log(comment);
  console.log(rating);
  console.log(recipientId);
  console.log(tripId);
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
