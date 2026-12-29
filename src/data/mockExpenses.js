const sampleExpenses = [
  {
    id: "hotel",
    name: "Hotel",
    amount: 600,
    currency: "EUR",
    icon: "bed-outline",
  },
  {
    id: "dinner",
    name: "Dinner",
    amount: 120,
    currency: "EUR",
    icon: "restaurant-outline",
  },
  {
    id: "transport",
    name: "Transport",
    amount: 150,
    currency: "EUR",
    icon: "bus-outline",
  },
];

const settlementPatterns = [
  ["settled", "unsettled", "settled"],
  ["unsettled", "settled", "unsettled"],
  ["settled", "unsettled"],
];

export function getMockExpenses(trip) {
  const activeMembers = (trip?.members ?? []).filter(
    (member) => member.role !== "invited",
  );
  const payerIndexes = [1, 0, 2];

  return sampleExpenses.map((expense, index) => {
    const participants =
      index === 2 ? activeMembers.slice(0, Math.min(2, activeMembers.length)) : activeMembers;
    const payer = activeMembers[payerIndexes[index]] ?? activeMembers[0];

    return {
      ...expense,
      id: `${trip?.id ?? "trip"}-${expense.id}`,
      tripId: trip?.id,
      paidBy: payer?.name ?? "Traveler",
      paidById: payer?.id ?? null,
      participantIds: participants.map((member) => member.id),
      participantCount: participants.length,
      createdBy: payer?.id ?? trip?.ownerId ?? null,
      splitMethod: "equally",
      customAmounts: {},
      settlements: Object.fromEntries(
        participants.map((member, participantIndex) => [
          member.id,
          settlementPatterns[index][participantIndex] ?? "unsettled",
        ]),
      ),
    };
  });
}
