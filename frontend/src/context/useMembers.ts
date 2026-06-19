import { useContext } from "react";

import { MembersContext } from "./membersContext";

export function useMembers() {
  const context = useContext(MembersContext);

  if (!context) {
    throw new Error("useMembers must be used inside MembersProvider");
  }

  return context;
}
