import { createContext, useEffect, useMemo, useState } from "react";

import { subscribeInvitations } from "../services/tripService";
import useAuth from "../hooks/useAuth";

export const InvitationsContext = createContext(null);

export function InvitationsProvider({ children }) {
  const { user } = useAuth();
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user?.id) {
      setInvitations([]);
      setLoading(false);
      setError(null);
      return undefined;
    }

    setLoading(true);
    setError(null);

    return subscribeInvitations(
      user,
      (trips) => {
        setInvitations(
          trips
            .filter((trip) => trip.status === "active")
            .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)),
        );
        setError(null);
        setLoading(false);
      },
      (err) => {
        console.error("Failed to load invitations:", err);
        setError("Could not load invitations.");
        setLoading(false);
      },
    );
  }, [user]);

  const value = useMemo(
    () => ({ invitations, count: invitations.length, loading, error }),
    [invitations, loading, error],
  );

  return (
    <InvitationsContext.Provider value={value}>
      {children}
    </InvitationsContext.Provider>
  );
}
