import type { Person } from "../types/person";

type PersonCardProps = {
  person: Person;
};

function PersonCard({ person }: PersonCardProps) {
  return (
    <div className="bg-white rounded-2xl shadow-md p-6 hover:shadow-lg transition">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">
        {person.fullName}
      </h2>

      <div className="space-y-2 text-gray-700">
        <p>
          <span className="font-semibold">Member ID:</span>{" "}
          {person.id}
        </p>

        <p>
          <span className="font-semibold">Branch:</span>{" "}
          {person.branch}
        </p>

        <p>
          <span className="font-semibold">Profession:</span>{" "}
          {person.profession}
        </p>

        <p>
          <span className="font-semibold">Generation:</span>{" "}
          {person.generation}
        </p>

        <p>
          <span className="font-semibold">District:</span>{" "}
          {person.district}
        </p>

        <p>
          <span className="font-semibold">Municipality:</span>{" "}
          {person.municipality}
        </p>

        <p>
          <span className="font-semibold">Ward:</span>{" "}
          {person.ward}
        </p>

        <p>
          <span className="font-semibold">DOB:</span>{" "}
          {person.dob}
        </p>

        <p>
          <span className="font-semibold">Status:</span>{" "}
          {person.isAlive ? "Alive" : "Deceased"}
        </p>
      </div>
    </div>
  );
}

export default PersonCard;
