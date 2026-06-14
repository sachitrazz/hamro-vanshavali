import {
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { useMembers }
from "../context/MembersContext";

import { resolvePhotoUrl } from "../lib/api";

import type { Person }
from "../types/Person";

type Props = {
  person: Person;
  level?: number;
};

function LineageNode({
  person,
  level = 0,
}: Props) {

  const { members } =
    useMembers();

  const children =
    members.filter(
      (member) =>
        member.fatherId === person.id
    );

  const [expanded, setExpanded] =
    useState(level < 2);

  return (

    <div>

      <div
   className="
  flex
  items-center
  gap-2
  py-2
  hover:bg-gray-50
  rounded-lg
"
        style={{
          paddingLeft:
            `${level * 24}px`,
        }}
      >

        {children.length > 0 ? (

          <button
            onClick={() =>
              setExpanded(!expanded)
            }
            className="
              w-5
              text-gray-600
            "
          >
            {expanded ? (
  <ChevronDown size={16} />
) : (
  <ChevronRight size={16} />
)}
          </button>

        ) : (

          <span className="w-5">
            •
          </span>

        )}

     <Link
  to={`/member/${person.id}`}
  className="
    flex
    items-center
    gap-2
    text-gray-800
    hover:text-black
    font-medium
  "
>
          <span className="h-7 w-7 shrink-0 overflow-hidden rounded-full border border-stone-200 bg-[linear-gradient(135deg,#eaf4df,#f8efe1)]">
            {resolvePhotoUrl(person.photo) ? (
              <img src={resolvePhotoUrl(person.photo)} alt={person.fullName} className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-full w-full items-center justify-center font-serif text-xs font-semibold text-[#4B7A27]">
                {person.fullName.trim().charAt(0) || "?"}
              </span>
            )}
          </span>

          {person.fullName}

  <span
  className="
    ml-2
    px-2
    py-0.5
    text-xs
    rounded-full
    bg-gray-100
    text-gray-600
  "
>
  Gen {person.generationLevel}
</span>

        </Link>

      </div>

      {expanded &&
        children.map((child) => (

          <LineageNode
            key={child.id}
            person={child}
            level={level + 1}
          />

        ))}

    </div>

  );

}

export default LineageNode;