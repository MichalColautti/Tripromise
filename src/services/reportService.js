import { addDoc, collection, serverTimestamp } from "firebase/firestore";

import { db } from "./firebase";

const REPORTS = "reports";

export const MAX_REPORT_DETAILS_LENGTH = 500;

export const REPORT_REASONS = [
  { value: "spam", label: "Spam or scam" },
  { value: "harassment", label: "Harassment or bullying" },
  { value: "inappropriate", label: "Inappropriate content" },
  { value: "fake_profile", label: "Fake profile" },
  { value: "other", label: "Something else" },
];

export async function reportUser({
  reporterId,
  reportedUserId,
  chatId,
  reason,
  details = "",
}) {
  if (!reporterId || !reportedUserId || reporterId === reportedUserId) {
    throw new Error("Invalid report.");
  }
  if (!REPORT_REASONS.some((item) => item.value === reason)) {
    throw new Error("Choose a reason for the report.");
  }

  await addDoc(collection(db, REPORTS), {
    reporterId,
    reportedUserId,
    chatId,
    reason,
    details: details.trim().slice(0, MAX_REPORT_DETAILS_LENGTH),
    status: "open",
    createdAt: serverTimestamp(),
  });
}
