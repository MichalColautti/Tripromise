import { useContext } from "react";

import { InvitationsContext } from "../context/InvitationsContext";

export default function useInvitations() {
  const context = useContext(InvitationsContext);
  if (!context) {
    throw new Error("useInvitations must be used inside InvitationsProvider");
  }
  return context;
}
