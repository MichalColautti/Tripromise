import {
  arrayRemove,
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  runTransaction,
  where,
  writeBatch,
} from "firebase/firestore";
import { getTripChatId, tripChatData } from "./chatService";
import { db } from "./firebase";
import { coverColors, coverIcons } from "../constants/tripCovers";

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

  return {
    id: person.id,
    name,
    photoURL: person.photoURL ?? null,
    role,
  };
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

function inferredFieldSource(trip, type) {
  const isDestination = type === "destination";
  const tripValue = isDestination ? trip.destination?.trim() : trip.startDate;
  const fieldPolls = (trip.polls ?? []).filter((poll) => poll.type === type);
  if (!tripValue) {
    return fieldPolls.length ? "vote" : null;
  }

  const hasMatchingClosedVote = fieldPolls.some((poll) => {
    if (poll.status !== "closed" || !poll.winnerId) {
      return false;
    }
    const winner = poll.options?.find((option) => option.id === poll.winnerId);
    if (!winner) {
      return false;
    }

    if (isDestination) {
      return winner.label?.trim() === tripValue;
    }
    return (
      winner.startDate === trip.startDate &&
      (winner.endDate ?? winner.startDate) === (trip.endDate ?? trip.startDate)
    );
  });

  return hasMatchingClosedVote ? "vote" : "organizer";
}

function fromSnap(snap) {
  const trip = { id: snap.id, ...snap.data() };
  return {
    ...trip,
    destinationSource:
      trip.destinationSource ?? inferredFieldSource(trip, "destination"),
    datesSource: trip.datesSource ?? inferredFieldSource(trip, "dates"),
  };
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
    async (snap) => {
      try {
        const trips = snap.docs
          .map(fromSnap)
          .filter((trip) => trip.activeMemberIds.includes(user.id))
          .sort((a, b) => b.createdAt - a.createdAt);

        const tripsWithPhotos = await Promise.all(
          trips.map((trip) => addMemberPhotos(trip)),
        );

        cacheAll(tripsWithPhotos);
        onChange(tripsWithPhotos);
      } catch (error) {
        onError?.(error);
      }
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

      addMemberPhotos(trip)
        .then((tripWithPhotos) => {
          tripCache.set(tripWithPhotos.id, tripWithPhotos);
          onChange(tripWithPhotos);
        })
        .catch(onError);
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
    destinationSource:
      draft.destinationMode === "vote"
        ? "vote"
        : draft.destinationMode === "set"
          ? "organizer"
          : null,
    startDate: draft.datesMode === "set" ? draft.dates.startDate : null,
    endDate: draft.datesMode === "set" ? draft.dates.endDate : null,
    datesSource:
      draft.datesMode === "vote"
        ? "vote"
        : draft.datesMode === "set"
          ? "organizer"
          : null,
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
  await mutatePoll(
    tripId,
    pollId,
    (poll) => {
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
    },
    userId,
  );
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
      return {
        ...trip,
        polls,
        destination: winner.label,
        destinationSource: "vote",
      };
    }
    if (poll.type === "dates") {
      return {
        ...trip,
        polls,
        startDate: winner.startDate,
        endDate: winner.endDate,
        datesSource: "vote",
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

function pollOptionChanged(type, originalOption, editedOption) {
  if (type === "dates") {
    return (
      originalOption.startDate !== editedOption.startDate ||
      originalOption.endDate !== editedOption.endDate
    );
  }

  return originalOption.label?.trim() !== editedOption.label?.trim();
}

function validateEditablePoll(poll) {
  if (!Array.isArray(poll.options) || poll.options.length < 2) {
    throw new Error("Each vote needs at least two options.");
  }

  if (poll.type === "dates") {
    const seenRanges = new Set();
    for (const option of poll.options) {
      if (!option.startDate) {
        throw new Error("Choose a date range for each option.");
      }
      const range = `${option.startDate}|${option.endDate ?? option.startDate}`;
      if (seenRanges.has(range)) {
        throw new Error("Date options must be different.");
      }
      seenRanges.add(range);
    }
    return;
  }

  const seenLabels = new Set();
  for (const option of poll.options) {
    const label = option.label?.trim() ?? "";
    if (!label) {
      throw new Error("Enter a value for every option.");
    }
    const key = label.toLowerCase();
    if (seenLabels.has(key)) {
      throw new Error("Vote options must be different.");
    }
    seenLabels.add(key);
  }
}

function mergeEditedPolls(currentPolls, originalPolls, editedPolls) {
  const originalById = new Map(originalPolls.map((poll) => [poll.id, poll]));
  const editedById = new Map(editedPolls.map((poll) => [poll.id, poll]));

  const mergedPolls = currentPolls.flatMap((currentPoll) => {
    const originalPoll = originalById.get(currentPoll.id);
    const editedPoll = editedById.get(currentPoll.id);
    if (originalPoll && !editedPoll) {
      if (originalPoll.type !== "custom" || currentPoll.type !== "custom") {
        throw new Error("Destination and date votes cannot be deleted.");
      }
      return [];
    }
    if (!originalPoll || !editedPoll) {
      return [currentPoll];
    }

    const reopened =
      originalPoll.status === "closed" && editedPoll.status === "open";
    const originalOptions = new Map(
      originalPoll.options.map((option) => [option.id, option]),
    );
    const editedOptions = new Map(
      editedPoll.options.map((option) => [option.id, option]),
    );
    const optionsChanged =
      originalOptions.size !== editedOptions.size ||
      [...originalOptions].some(([optionId, originalOption]) => {
        const editedOption = editedOptions.get(optionId);
        return (
          !editedOption ||
          pollOptionChanged(currentPoll.type, originalOption, editedOption)
        );
      });

    if (!reopened && !optionsChanged) {
      return [currentPoll];
    }

    if (optionsChanged) {
      const editingReopenedPoll =
        reopened && ["closed", "open"].includes(currentPoll.status);
      if (
        !editingReopenedPoll &&
        (originalPoll.status !== "open" || currentPoll.status !== "open")
      ) {
        throw new Error(
          "A vote changed while you were editing. Please reopen the editor and try again.",
        );
      }

      validateEditablePoll(editedPoll);
      const mergedOptions = [];

      for (const currentOption of currentPoll.options) {
        if (!originalOptions.has(currentOption.id)) {
          // Keep suggestions added by participants while the editor was open.
          mergedOptions.push(currentOption);
          continue;
        }

        const editedOption = editedOptions.get(currentOption.id);
        if (!editedOption) {
          continue;
        }

        const originalOption = originalOptions.get(currentOption.id);
        if (
          !pollOptionChanged(currentPoll.type, originalOption, editedOption)
        ) {
          mergedOptions.push(currentOption);
        } else if (currentPoll.type === "dates") {
          mergedOptions.push({
            ...currentOption,
            startDate: editedOption.startDate,
            endDate: editedOption.endDate,
          });
        } else {
          mergedOptions.push({
            ...currentOption,
            label: editedOption.label.trim(),
          });
        }
      }

      for (const editedOption of editedPoll.options) {
        if (!originalOptions.has(editedOption.id)) {
          mergedOptions.push({ ...editedOption, voterIds: [] });
        }
      }

      if (mergedOptions.length < 2) {
        throw new Error("Each vote needs at least two options.");
      }

      return [
        {
          ...currentPoll,
          status: reopened ? "open" : currentPoll.status,
          winnerId: reopened ? null : currentPoll.winnerId,
          options: mergedOptions,
        },
      ];
    }

    return [
      {
        ...currentPoll,
        status: "open",
        winnerId: null,
      },
    ];
  });

  const currentIds = new Set(currentPolls.map((poll) => poll.id));
  const newPolls = editedPolls.filter(
    (poll) => !originalById.has(poll.id) && !currentIds.has(poll.id),
  );
  newPolls.forEach(validateEditablePoll);

  return [...mergedPolls, ...newPolls];
}

export async function saveTripEdits(
  tripId,
  userId,
  {
    name,
    description,
    destination,
    destinationSource,
    startDate,
    endDate,
    datesSource,
    cover,
    originalPolls,
    polls,
  },
) {
  const trimmedName = name.trim();
  const trimmedDescription = description.trim();
  const trimmedDestination = destination.trim();

  if (!trimmedName || trimmedName.length > 60) {
    throw new Error("Enter a trip name up to 60 characters long.");
  }
  if (trimmedDescription.length > 300 || trimmedDestination.length > 60) {
    throw new Error("One of the trip fields is too long.");
  }

  const tripRef = doc(db, "trips", tripId);
  const chatRef = doc(db, "chats", getTripChatId(tripId));
  let savedTrip;

  await runTransaction(db, async (tx) => {
    const tripSnap = await tx.get(tripRef);
    if (!tripSnap.exists()) {
      throw new Error("Trip not found.");
    }

    const currentTrip = fromSnap(tripSnap);
    if (currentTrip.ownerId !== userId) {
      throw new Error("Only the organizer can edit this trip.");
    }
    if (currentTrip.status !== "active") {
      throw new Error("Only active trips can be edited.");
    }

    const nextCover = cover ?? currentTrip.cover;
    if (
      !coverColors.includes(nextCover?.color) ||
      !coverIcons.includes(nextCover?.icon)
    ) {
      throw new Error("Choose a valid trip cover.");
    }

    const originalPollById = new Map(
      (originalPolls ?? []).map((poll) => [poll.id, poll]),
    );
    const editedPollById = new Map(
      (polls ?? []).map((poll) => [poll.id, poll]),
    );
    const reopenedPolls = (currentTrip.polls ?? []).filter((poll) => {
      const originalPoll = originalPollById.get(poll.id);
      const editedPoll = editedPollById.get(poll.id);
      return originalPoll?.status === "closed" && editedPoll?.status === "open";
    });

    let nextDestination = trimmedDestination || null;
    let nextDestinationSource =
      destinationSource === undefined
        ? currentTrip.destinationSource
        : destinationSource;
    let nextStartDate =
      startDate === undefined ? (currentTrip.startDate ?? null) : startDate;
    let nextEndDate =
      endDate === undefined ? (currentTrip.endDate ?? null) : endDate;
    let nextDatesSource =
      datesSource === undefined ? currentTrip.datesSource : datesSource;

    for (const poll of reopenedPolls) {
      const winner = poll.options.find((option) => option.id === poll.winnerId);
      if (!winner) {
        continue;
      }

      if (
        poll.type === "destination" &&
        nextDestinationSource === "vote" &&
        typeof winner.label === "string" &&
        typeof currentTrip.destination === "string" &&
        currentTrip.destination === winner.label &&
        (!trimmedDestination ||
          trimmedDestination === currentTrip.destination.trim())
      ) {
        nextDestination = null;
      }

      if (poll.type === "dates" && nextDatesSource === "vote") {
        const winnerEndDate = winner.endDate ?? winner.startDate;
        const tripEndDate = currentTrip.endDate ?? currentTrip.startDate;
        if (
          currentTrip.startDate === winner.startDate &&
          tripEndDate === winnerEndDate
        ) {
          nextStartDate = null;
          nextEndDate = null;
        }
      }
    }

    const nameChanged = currentTrip.name !== trimmedName;
    savedTrip = withMemberIndexes({
      ...currentTrip,
      name: trimmedName,
      description: trimmedDescription,
      destination: nextDestination,
      destinationSource: nextDestinationSource,
      startDate: nextStartDate,
      endDate: nextEndDate,
      datesSource: nextDatesSource,
      cover: { color: nextCover.color, icon: nextCover.icon },
      polls: mergeEditedPolls(
        currentTrip.polls ?? [],
        originalPolls ?? [],
        polls ?? [],
      ),
    });

    const { id, ...tripData } = savedTrip;
    tx.set(tripRef, clean(tripData));

    if (nameChanged) {
      tx.set(chatRef, tripChatData(savedTrip), { merge: true });
    }
  });

  tripCache.set(tripId, savedTrip);
  return savedTrip;
}

async function addMemberPhotos(trip) {
  const members = await Promise.all(
    (trip.members ?? []).map(async (member) => {
      const profileSnap = await getDoc(doc(db, "userProfiles", member.id));

      if (!profileSnap.exists()) {
        return { ...member, photoURL: null };
      }

      return {
        ...member,
        photoURL: profileSnap.data().photoURL ?? null,
      };
    }),
  );

  return { ...trip, members };
}
