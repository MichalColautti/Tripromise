import { getInitials } from "../utils/text";
import {
  arrayRemove,
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  runTransaction,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { getTripChatId, tripChatData } from "./chatService";
import { db } from "./firebase";

const tripsRef = collection(db, "trips");

// cache potrzebny, żeby getTrip() zostało synchroniczne jak w mocku
const tripCache = new Map();
let idCounter = 0;

function createId(prefix) {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}-${idCounter}`;
}

function displayName(person) {
  return person.name?.trim() || person.email?.split("@")[0] || "Traveler";
}

function toMember(person, role) {
  const name = displayName(person);
  return { id: person.id, name, initials: getInitials(name), role };
}

function textOption(label, voterIds = []) {
  return { id: createId("option"), label: label.trim(), voterIds };
}

function dateOption({ startDate, endDate }, voterIds = []) {
  return { id: createId("option"), startDate, endDate, voterIds };
}

function createPoll({ type, question, allowMultiple, createdBy, options }) {
  return {
    id: createId("poll"),
    type,
    question,
    allowMultiple,
    createdBy,
    status: "open",
    winnerId: null,
    options,
  };
}

// pola pomocnicze do zapytań i reguł; zawsze wyliczane z members
function withMemberIndexes(trip) {
  return {
    ...trip,
    memberIds: trip.members.map((m) => m.id),
    activeMemberIds: trip.members
      .filter((m) => m.role !== "invited")
      .map((m) => m.id),
  };
}

// Firestore nie przyjmuje undefined
function clean(data) {
  return JSON.parse(JSON.stringify(data));
}

function fromSnap(snap) {
  return { id: snap.id, ...snap.data() };
}

function cacheAll(trips) {
  trips.forEach((trip) => tripCache.set(trip.id, trip));
}

// atomowa zmiana wycieczki: bezpieczne przy równoczesnych głosach
async function mutateTrip(tripId, update) {
  const ref = doc(db, "trips", tripId);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) {
      throw new Error("Trip not found.");
    }
    const { id, ...next } = withMemberIndexes(update(fromSnap(snap)));
    tx.set(ref, clean(next));
  });
}

// tylko aktywny członek aktywnego tripu może głosować; wyjątek w callbacku
// przerywa transakcję (nic nie jest zapisywane)
function assertCanVote(trip, userId) {
  if (!trip.activeMemberIds.includes(userId) || trip.status !== "active") {
    throw new Error("Only trip members can vote.");
  }
}

function mutatePoll(tripId, pollId, update, userId) {
  return mutateTrip(tripId, (trip) => {
    assertCanVote(trip, userId);
    return {
      ...trip,
      polls: trip.polls.map((poll) =>
        poll.id === pollId ? update(poll) : poll,
      ),
    };
  });
}

/* ---------- odczyt ---------- */

export function subscribeTrips(user, onChange, onError) {
  const q = query(tripsRef, where("memberIds", "array-contains", user.id));
  return onSnapshot(
    q,
    (snap) => {
      const trips = snap.docs
        .map(fromSnap)
        .filter((trip) => trip.activeMemberIds.includes(user.id))
        .sort((a, b) => b.createdAt - a.createdAt);
      cacheAll(trips);
      onChange(trips);
    },
    onError,
  );
}

// zaproszenia: wycieczki, w których user ma rolę "invited"
export function subscribeInvitations(user, onChange, onError) {
  const q = query(tripsRef, where("memberIds", "array-contains", user.id));
  return onSnapshot(
    q,
    (snap) => {
      const invites = snap.docs
        .map(fromSnap)
        .filter((trip) =>
          trip.members.some((m) => m.id === user.id && m.role === "invited"),
        );
      cacheAll(invites);
      onChange(invites);
    },
    onError,
  );
}

export function getTrip(tripId) {
  return tripCache.get(tripId) ?? null;
}

export async function fetchTrip(tripId) {
  const snap = await getDoc(doc(db, "trips", tripId));
  if (!snap.exists()) {
    return null;
  }
  const trip = fromSnap(snap);
  tripCache.set(trip.id, trip);
  return trip;
}

export function subscribeTrip(tripId, onChange, onError) {
  return onSnapshot(
    doc(db, "trips", tripId),
    (snap) => {
      if (!snap.exists()) {
        tripCache.delete(tripId);
        onChange(null);
        return;
      }
      const trip = fromSnap(snap);
      tripCache.set(trip.id, trip);
      onChange(trip);
    },
    onError,
  );
}

/* ---------- zapis ---------- */

export async function createTrip(user, draft, invitedFriends) {
  const polls = [];
  if (draft.destinationMode === "vote") {
    polls.push(
      createPoll({
        type: "destination",
        question: "Where should we go?",
        allowMultiple: false,
        createdBy: user.id,
        options: draft.destinationOptions.map((label) => textOption(label)),
      }),
    );
  }
  if (draft.datesMode === "vote") {
    polls.push(
      createPoll({
        type: "dates",
        question: "When should we go?",
        allowMultiple: true,
        createdBy: user.id,
        options: draft.dateOptions.map((range) => dateOption(range)),
      }),
    );
  }

  const ref = doc(tripsRef); // id generowane lokalnie
  const trip = withMemberIndexes({
    id: ref.id,
    name: draft.name.trim(),
    description: draft.description.trim(),
    cover: draft.cover,
    ownerId: user.id,
    destination:
      draft.destinationMode === "set" ? draft.destination.trim() : null,
    startDate: draft.datesMode === "set" ? draft.dates.startDate : null,
    endDate: draft.datesMode === "set" ? draft.dates.endDate : null,
    members: [
      toMember(user, "owner"),
      ...invitedFriends.map((friend) => toMember(friend, "invited")),
    ],
    polls,
    createdAt: Date.now(),
    status: "active",
  });

  const { id, ...data } = trip;
  const batch = writeBatch(db);
  batch.set(ref, clean(data));
  batch.set(doc(db, "chats", getTripChatId(trip.id)), tripChatData(trip));
  await batch.commit();
  tripCache.set(trip.id, trip);
  return trip;
}

export async function inviteFriends(tripId, friends) {
  await mutateTrip(tripId, (trip) => {
    const existing = new Set(trip.members.map((m) => m.id));
    const newMembers = friends
      .filter((friend) => !existing.has(friend.id))
      .map((friend) => toMember(friend, "invited"));
    return { ...trip, members: [...trip.members, ...newMembers] };
  });
}

// czat tripu zakładany/aktualizowany w tej samej transakcji; czatu nie czytamy
// (zaproszony nie jest jeszcze jego członkiem), merge-set na brakującym dokumencie to create
export async function acceptInvitation(tripId, userId) {
  const ref = doc(db, "trips", tripId);
  const chatRef = doc(db, "chats", getTripChatId(tripId));
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) {
      throw new Error("Trip not found.");
    }
    const trip = fromSnap(snap);
    if (!trip.members.some((m) => m.id === userId && m.role === "invited")) {
      return;
    }
    const { id, ...next } = withMemberIndexes({
      ...trip,
      members: trip.members.map((m) =>
        m.id === userId ? { ...m, role: "member" } : m,
      ),
    });
    tx.set(ref, clean(next));
    tx.set(chatRef, tripChatData({ id: tripId, ...next }), { merge: true });
  });
}

export function canLeaveTrip(trip, userId) {
  return (
    Boolean(trip) &&
    trip.status === "active" &&
    trip.ownerId !== userId &&
    trip.activeMemberIds.includes(userId)
  );
}

async function isTripChatMember(chatRef) {
  try {
    const snap = await getDoc(chatRef);
    return snap.exists();
  } catch {
    return false;
  }
}

export async function leaveTrip(tripId, userId) {
  const ref = doc(db, "trips", tripId);
  const chatRef = doc(db, "chats", getTripChatId(tripId));
  const updateChat = await isTripChatMember(chatRef);

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) {
      throw new Error("Trip not found.");
    }
    const trip = fromSnap(snap);
    if (!canLeaveTrip(trip, userId)) {
      throw new Error("You can't leave this trip.");
    }
    const { id, ...next } = withMemberIndexes({
      ...trip,
      members: trip.members.filter((member) => member.id !== userId),
      polls: withoutVotesFrom(trip.polls, userId),
    });
    tx.set(ref, clean(next));
    if (updateChat) {
      tx.update(chatRef, { memberIds: arrayRemove(userId) });
    }
  });

  tripCache.delete(tripId);
}

export function canRemoveMember(trip, userId, member) {
  return (
    Boolean(trip && member) &&
    trip.status === "active" &&
    trip.ownerId === userId &&
    member.id !== userId
  );
}

function withoutVotesFrom(polls, userId) {
  return polls.map((poll) =>
    poll.status === "open"
      ? {
          ...poll,
          options: poll.options.map((option) => ({
            ...option,
            voterIds: option.voterIds.filter((voterId) => voterId !== userId),
          })),
        }
      : poll,
  );
}

export async function removeMember(tripId, userId, memberId) {
  const ref = doc(db, "trips", tripId);
  const chatRef = doc(db, "chats", getTripChatId(tripId));

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) {
      throw new Error("Trip not found.");
    }
    const trip = fromSnap(snap);
    const member = trip.members.find((item) => item.id === memberId);
    if (!member) {
      return;
    }
    if (!canRemoveMember(trip, userId, member)) {
      throw new Error("You can't remove this person.");
    }
    const next = withMemberIndexes({
      ...trip,
      members: trip.members.filter((item) => item.id !== memberId),
      polls: withoutVotesFrom(trip.polls, memberId),
    });
    const { id, ...data } = next;
    tx.set(ref, clean(data));
    if (member.role !== "invited") {
      tx.set(chatRef, tripChatData(next), { merge: true });
    }
  });
}

export async function declineInvitation(tripId, userId) {
  await mutateTrip(tripId, (trip) => ({
    ...trip,
    members: trip.members.filter(
      (m) => !(m.id === userId && m.role === "invited"),
    ),
  }));
}

export async function castVote(tripId, pollId, optionId, userId) {
  await mutatePoll(tripId, pollId, (poll) => {
    if (poll.status !== "open") {
      return poll;
    }
    return {
      ...poll,
      options: poll.options.map((option) => {
        const hasVoted = option.voterIds.includes(userId);
        if (option.id === optionId) {
          return {
            ...option,
            voterIds: hasVoted
              ? option.voterIds.filter((id) => id !== userId)
              : [...option.voterIds, userId],
          };
        }
        if (!poll.allowMultiple && hasVoted) {
          return {
            ...option,
            voterIds: option.voterIds.filter((id) => id !== userId),
          };
        }
        return option;
      }),
    };
  }, userId);
}

export async function addPollOption(tripId, pollId, value, userId) {
  await mutatePoll(
    tripId,
    pollId,
    (poll) => ({
      ...poll,
      options: [
        ...poll.options,
        poll.type === "dates" ? dateOption(value) : textOption(value),
      ],
    }),
    userId,
  );
}

export async function createCustomPoll(
  tripId,
  userId,
  { question, options, allowMultiple },
) {
  await mutateTrip(tripId, (trip) => {
    assertCanVote(trip, userId);
    return {
      ...trip,
      polls: [
        ...trip.polls,
        createPoll({
          type: "custom",
          question: question.trim(),
          allowMultiple,
          createdBy: userId,
          options: options.map((label) => textOption(label)),
        }),
      ],
    };
  });
}

export function getLeadingOption(poll) {
  return poll.options.reduce(
    (leader, option) =>
      !leader || option.voterIds.length > leader.voterIds.length
        ? option
        : leader,
    null,
  );
}

export async function closePoll(tripId, pollId) {
  await mutateTrip(tripId, (trip) => {
    const poll = trip.polls.find((item) => item.id === pollId);
    const winner = poll ? getLeadingOption(poll) : null;
    if (!winner) {
      return trip;
    }

    const polls = trip.polls.map((item) =>
      item.id === pollId
        ? { ...item, status: "closed", winnerId: winner.id }
        : item,
    );

    if (poll.type === "destination") {
      return { ...trip, polls, destination: winner.label };
    }
    if (poll.type === "dates") {
      return {
        ...trip,
        polls,
        startDate: winner.startDate,
        endDate: winner.endDate,
      };
    }
    return { ...trip, polls };
  });
}

export async function closeTrip(tripId) {
  await mutateTrip(tripId, (trip) => ({
    ...trip,
    status: "completed",
    polls: (trip.polls ?? []).map((poll) => ({
      ...poll,
      status: "closed",
    })),
  }));
}
