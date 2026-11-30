import { daysFromToday } from "../utils/dates";
import { getInitials } from "../utils/text";

const MOCK_DELAY_MS = 350;

const trips = new Map();
const listeners = new Set();
const seededUserIds = new Set();
let idCounter = 0;

function wait() {
  return new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
}

function createId(prefix) {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`;
}

function notify() {
  listeners.forEach((listener) => listener());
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

function seedDemoTrip(user) {
  if (seededUserIds.has(user.id)) {
    return;
  }
  seededUserIds.add(user.id);

  const sofia = { id: "demo-sofia", name: "Sofia Rossi" };
  const lucas = { id: "demo-lucas", name: "Lucas Meyer" };
  const maya = { id: "demo-maya", name: "Maya Chen" };
  const id = createId("trip");

  trips.set(id, {
    id,
    name: "Lisbon Weekend",
    description: "Tiles, pastéis de nata and sunset walks by the river.",
    cover: { color: "#E07A3F", icon: "sunny" },
    ownerId: sofia.id,
    destination: "Lisbon, Portugal",
    startDate: null,
    endDate: null,
    members: [
      toMember(sofia, "owner"),
      toMember(user, "member"),
      toMember(lucas, "member"),
      toMember(maya, "invited"),
    ],
    polls: [
      createPoll({
        type: "dates",
        question: "When should we go?",
        allowMultiple: true,
        createdBy: sofia.id,
        options: [
          dateOption(
            { startDate: daysFromToday(30), endDate: daysFromToday(33) },
            [sofia.id, lucas.id],
          ),
          dateOption(
            { startDate: daysFromToday(44), endDate: daysFromToday(47) },
            [sofia.id],
          ),
          dateOption(
            { startDate: daysFromToday(58), endDate: daysFromToday(60) },
            [lucas.id],
          ),
        ],
      }),
      createPoll({
        type: "custom",
        question: "Where should we stay?",
        allowMultiple: false,
        createdBy: lucas.id,
        options: [
          textOption("Apartment in Alfama", [lucas.id]),
          textOption("Hostel near Bairro Alto"),
          textOption("Hotel by the river", [sofia.id]),
        ],
      }),
    ],
    createdAt: Date.now() - 86400000,
  });
}

function getTripsForUser(userId) {
  return [...trips.values()]
    .filter((trip) =>
      trip.members.some((member) => member.id === userId && member.role !== "invited"),
    )
    .sort((a, b) => b.createdAt - a.createdAt);
}

function updateTrip(tripId, update) {
  const trip = trips.get(tripId);
  if (!trip) {
    throw new Error("Trip not found.");
  }
  trips.set(tripId, update(trip));
  notify();
}

function updatePoll(tripId, pollId, update) {
  updateTrip(tripId, (trip) => ({
    ...trip,
    polls: trip.polls.map((poll) => (poll.id === pollId ? update(poll) : poll)),
  }));
}

export function subscribeTrips(user, onChange) {
  seedDemoTrip(user);
  const emit = () => onChange(getTripsForUser(user.id));
  listeners.add(emit);
  emit();
  return () => listeners.delete(emit);
}

export function getTrip(tripId) {
  return trips.get(tripId) ?? null;
}

export function subscribeTrip(tripId, onChange) {
  const emit = () => onChange(trips.get(tripId) ?? null);
  listeners.add(emit);
  emit();
  return () => listeners.delete(emit);
}

export async function createTrip(user, draft, invitedFriends) {
  await wait();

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

  const trip = {
    id: createId("trip"),
    name: draft.name.trim(),
    description: draft.description.trim(),
    cover: draft.cover,
    ownerId: user.id,
    destination: draft.destinationMode === "set" ? draft.destination.trim() : null,
    startDate: draft.datesMode === "set" ? draft.dates.startDate : null,
    endDate: draft.datesMode === "set" ? draft.dates.endDate : null,
    members: [
      toMember(user, "owner"),
      ...invitedFriends.map((friend) => toMember(friend, "invited")),
    ],
    polls,
    createdAt: Date.now(),
  };

  trips.set(trip.id, trip);
  notify();
  return trip;
}

export async function inviteFriends(tripId, friends) {
  await wait();
  updateTrip(tripId, (trip) => {
    const memberIds = new Set(trip.members.map((member) => member.id));
    const newMembers = friends
      .filter((friend) => !memberIds.has(friend.id))
      .map((friend) => toMember(friend, "invited"));
    return { ...trip, members: [...trip.members, ...newMembers] };
  });
}

export async function castVote(tripId, pollId, optionId, userId) {
  updatePoll(tripId, pollId, (poll) => {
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
          return { ...option, voterIds: option.voterIds.filter((id) => id !== userId) };
        }
        return option;
      }),
    };
  });
}

export async function addPollOption(tripId, pollId, value) {
  await wait();
  updatePoll(tripId, pollId, (poll) => ({
    ...poll,
    options: [
      ...poll.options,
      poll.type === "dates" ? dateOption(value) : textOption(value),
    ],
  }));
}

export async function createCustomPoll(tripId, userId, { question, options, allowMultiple }) {
  await wait();
  updateTrip(tripId, (trip) => ({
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
  }));
}

export function getLeadingOption(poll) {
  return poll.options.reduce(
    (leader, option) =>
      !leader || option.voterIds.length > leader.voterIds.length ? option : leader,
    null,
  );
}

export async function closePoll(tripId, pollId) {
  await wait();
  updateTrip(tripId, (trip) => {
    const poll = trip.polls.find((item) => item.id === pollId);
    const winner = poll ? getLeadingOption(poll) : null;
    if (!winner) {
      return trip;
    }

    const polls = trip.polls.map((item) =>
      item.id === pollId ? { ...item, status: "closed", winnerId: winner.id } : item,
    );

    if (poll.type === "destination") {
      return { ...trip, polls, destination: winner.label };
    }
    if (poll.type === "dates") {
      return { ...trip, polls, startDate: winner.startDate, endDate: winner.endDate };
    }
    return { ...trip, polls };
  });
}
