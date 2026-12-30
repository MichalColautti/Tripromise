import { useCallback, useEffect, useSyncExternalStore } from "react";

import {
  getExpensesSnapshot,
  initializeExpenses,
  subscribeToExpenses,
} from "../data/expensesStore";

export default function useTripExpenses(trip) {
  const tripId = trip?.id ?? null;
  const subscribe = useCallback(
    (listener) => subscribeToExpenses(tripId, listener),
    [tripId],
  );
  const getSnapshot = useCallback(
    () => getExpensesSnapshot(tripId),
    [tripId],
  );
  const expenses = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    initializeExpenses(trip);
  }, [trip]);

  return expenses;
}
