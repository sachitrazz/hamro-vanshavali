import {
  createContext,
  createElement,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";

import { people } from "../data/People";
import type { Person } from "../types/person";

export type MembersContextType = {
  members: Person[];
  setMembers: Dispatch<SetStateAction<Person[]>>;
};

export const MembersContext = createContext<MembersContextType | null>(null);

export function MembersProvider({ children }: { children: ReactNode }) {
  const [members, setMembers] = useState<Person[]>(people);

  return createElement(
    MembersContext.Provider,
    { value: { members, setMembers } },
    children,
  );
}
