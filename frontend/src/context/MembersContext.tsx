import { useState, type ReactNode } from "react";

import { people } from "../data/People";
import type { Person } from "../types/person";
import { MembersContext } from "./membersContext";

export function MembersProvider({ children }: { children: ReactNode }) {
  const [members, setMembers] = useState<Person[]>(people);

  return (
    <MembersContext.Provider value={{ members, setMembers }}>
      {children}
    </MembersContext.Provider>
  );
}
