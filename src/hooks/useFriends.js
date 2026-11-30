import { useEffect, useState } from "react";

import { subscribeFriends } from "../services/friendService";
import useAuth from "./useAuth";

export default function useFriends() {
  const { user } = useAuth();
  const [state, setState] = useState({ friends: [], loading: true, error: null });

  useEffect(() => {
    if (!user?.id) {
      return undefined;
    }

    return subscribeFriends(
      user.id,
      (friends) => setState({ friends, loading: false, error: null }),
      () =>
        setState((current) => ({
          ...current,
          loading: false,
          error: "We couldn't load your friends. Please try again.",
        })),
    );
  }, [user?.id]);

  return state;
}
