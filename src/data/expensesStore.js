import { getMockExpenses } from "./mockExpenses";

const expensesByTrip = new Map();
const listenersByTrip = new Map();
const EMPTY_EXPENSES = [];

function notifyTrip(tripId) {
  listenersByTrip.get(tripId)?.forEach((listener) => listener());
}

export function initializeExpenses(trip) {
  if (!trip?.id || expensesByTrip.has(trip.id)) {
    return;
  }

  expensesByTrip.set(trip.id, getMockExpenses(trip));
  notifyTrip(trip.id);
}

export function getExpensesSnapshot(tripId) {
  return expensesByTrip.get(tripId) ?? EMPTY_EXPENSES;
}

export function areAllExpensesSettled(tripId) {
  const expenses = expensesByTrip.get(tripId);
  if (!expenses) {
    return false;
  }

  return expenses.every((expense) => {
    const participantIds = expense.participantIds ?? [];
    return (
      participantIds.length > 0 &&
      participantIds.every((id) => expense.settlements?.[id] === "settled")
    );
  });
}

export function subscribeToExpenses(tripId, listener) {
  if (!tripId) {
    return () => {};
  }

  const listeners = listenersByTrip.get(tripId) ?? new Set();
  listeners.add(listener);
  listenersByTrip.set(tripId, listeners);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      listenersByTrip.delete(tripId);
    }
  };
}

export function saveExpense(tripId, expense) {
  const currentExpenses = getExpensesSnapshot(tripId);
  const savedExpense = {
    ...expense,
    id: expense.id ?? `expense-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    tripId,
  };
  const existingIndex = currentExpenses.findIndex(
    (item) => item.id === savedExpense.id,
  );
  const nextExpenses = [...currentExpenses];

  if (existingIndex < 0) {
    nextExpenses.unshift(savedExpense);
  } else {
    nextExpenses[existingIndex] = savedExpense;
  }

  expensesByTrip.set(tripId, nextExpenses);
  notifyTrip(tripId);
  return savedExpense;
}

export function deleteExpense(tripId, expenseId) {
  const currentExpenses = getExpensesSnapshot(tripId);
  const nextExpenses = currentExpenses.filter((expense) => expense.id !== expenseId);
  if (nextExpenses.length === currentExpenses.length) {
    return false;
  }

  expensesByTrip.set(tripId, nextExpenses);
  notifyTrip(tripId);
  return true;
}
