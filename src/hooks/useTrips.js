import { useEffect, useState } from "react";

import {
  getTrip,
  subscribeTrip,
  subscribeTrips,
} from "../services/tripService";
import useAuth from "./useAuth";

export function useTrips() {
  const { user } = useAuth();
  const [trips, setTrips] = useState([]);

  useEffect(() => {
    if (!user?.id) {
      return undefined;
    }
    return subscribeTrips(user, setTrips);
  }, [user]);

  return trips;
}

export function useTrip(tripId) {
  const [trip, setTrip] = useState(() => getTrip(tripId));

  useEffect(() => subscribeTrip(tripId, setTrip), [tripId]);

  return trip;
}

export function useCompletedTrips() {
  const { user } = useAuth();
  const [trips, setTrips] = useState([]);

  useEffect(() => {
    if (!user?.id) {
      return undefined;
    }

    return subscribeTrips(user, setTrips, undefined, "completed");
  }, [user]);

  return trips;
}
