import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import type { ReactNode } from "react";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import { useMembers } from "../context/MembersContext";
import { resolvePhotoUrl } from "../lib/api";
import type { Person } from "../types/Person";
import {
  buildFamilyIndex,
  describeFounderDistance,
  getChildren,
  getDescendantCount,
  getFather,
  getGrandchildren,
  getGrandfather,
  getLineagePath,
  getSiblings,
} from "../lib/relationships";

function MemberProfile() {
  const { id } = useParams();
  const { members } = useMembers();
  const memberId = Number(id);

  // Lookup maps are rebuilt only when the members array changes.
  const index = useMemo(() => buildFamilyIndex(members), [members]);
  const person = useMemo(() => index.byId.get(memberId), [index, memberId]);

  // All relationship derivations happen once per (person, index) change.
  const relations = useMemo(() => {
    if (!person) return null;
    const lineagePath = getLineagePath(index, person);
    const founder = lineagePath[0];
    const distance = lineagePath.length - 1;
    return {
      lineagePath,
      founder,
      distance,
      isFounder: person.fatherId == null,
      founderLabel: describeFounderDistance(distance, person.gender),
      father: getFather(index, person),
      siblings: getSiblings(index, person),
      children: getChildren(index, person),
      grandfather: getGrandfather(index, person),
      grandchildren: getGrandchildren(index, person),
      descendantCount: getDescendantCount(index, person),
    };
  }, [index, person]);

  if (!person || !relations) {
    return (
      <div className="min-h-screen bg-[#f7f4ef] text-stone-950">
        <Navbar />
        <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">Member not found</p>
            <h1 className="mt-3 font-serif text-3xl font-semibold">No record exists for this profile.</h1>
            <Link to="/members" className="mt-6 inline-flex rounded-xl bg-stone-950 px-5 py-3 text-sm font-semibold text-white">
              Return to archive
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const {
    lineagePath,
    founder,
    isFounder,
    founderLabel,
    father,
    siblings,
    children,
    grandfather,
    grandchildren,
    descendantCount,
  } = relations;

  return (
    <div className="min-h-screen bg-[#f7f4ef] text-stone-950">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 pb-12 pt-6 sm:px-6 lg:px-8">
        {/* ---------------------------------------------------------------- */}
        {/* Hero                                                             */}
        {/* ---------------------------------------------------------------- */}
        <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
          <div className="h-2 bg-[linear-gradient(90deg,#4B7A27,#d6a14a,#6f8fb8)]" />
          <div className="grid gap-6 p-5 md:grid-cols-[140px_1fr_auto] md:items-center">
            <div className="h-32 w-32 overflow-hidden rounded-2xl border border-stone-200 bg-[linear-gradient(135deg,#eaf4df,#f8efe1)]">
              {person.photo ? (
                <img src={resolvePhotoUrl(person.photo)} alt={person.fullName} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-serif text-5xl font-semibold text-[#4B7A27]">
                  {person.fullName.charAt(0)}
                </div>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">Generation {person.generationLevel}</p>
                <span className="text-stone-300">·</span>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#9a7b3f]">
                  {isFounder ? "Family Founder" : founderLabel}
                </p>
              </div>
              <h1 className="mt-2 font-serif text-4xl font-semibold">{person.fullName}</h1>
              {person.profession && <p className="mt-1 text-sm text-stone-500">{person.profession}</p>}
            </div>
            <span className="rounded-full border border-stone-200 bg-[#fbf8f1] px-4 py-2 text-sm font-semibold text-stone-700">
              {person.isDeceased ? "Deceased" : "Living"}
            </span>
          </div>
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* Personal information                                             */}
        {/* ---------------------------------------------------------------- */}
        <section className="mt-5 grid gap-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Info label="Profession" value={person.profession ?? "Not recorded"} />
            <Info label="Marital status" value={person.maritalStatus ?? "Unknown"} />
            <Info label="Date of birth" value={person.dob || "Unknown"} />
            <Info label="Spouse" value={person.spouseName ?? "Not recorded"} />
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">Address</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Small label="Country" value={person.address.country ?? "Nepal"} />
                <Small label="District" value={person.address.district || "Unknown"} />
                <Small label="Municipality" value={person.address.municipality || "Unknown"} />
                <Small label="Ward" value={String(person.address.ward ?? "Unknown")} />
                <Small label="Tole" value={person.address.tole ?? "Not listed"} />
              </div>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">Contact</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Small label="Mobile" value={person.mobile ?? "Not listed"} />
                <Small label="Email" value={person.email ?? "Not listed"} />
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* RELATIONSHIP ENGINE                                              */}
        {/* ================================================================ */}
        <div className="mt-10 flex items-center gap-4">
          <span className="h-px flex-1 bg-stone-200" />
          <p className="font-serif text-sm uppercase tracking-[0.3em] text-stone-400">Genealogy</p>
          <span className="h-px flex-1 bg-stone-200" />
        </div>

        {/* Section 1 — Lineage Position ----------------------------------- */}
        <section className="mt-6 overflow-hidden rounded-2xl border border-stone-200 bg-[linear-gradient(180deg,#ffffff,#fbf8f1)]">
          <div className="h-1 bg-[linear-gradient(90deg,#4B7A27,#d6a14a,#6f8fb8)]" />
          <div className="grid gap-8 p-7 lg:grid-cols-[280px_1fr] lg:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">Lineage Position</p>
              <h2 className="mt-3 font-serif text-4xl font-semibold leading-tight text-stone-950">
                {isFounder ? "Founder" : founderLabel}
              </h2>
              {!isFounder && founder && (
                <p className="mt-2 text-stone-600">
                  of <span className="font-serif text-lg font-semibold text-stone-900">{founder.fullName}</span>
                </p>
              )}
              {isFounder && (
                <p className="mt-2 text-stone-600">The root ancestor of this archive.</p>
              )}
            </div>

            <div className="lg:border-l lg:border-stone-200 lg:pl-8">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">Lineage Path</p>
              <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-2">
                {lineagePath.map((ancestor, idx) => {
                  const isCurrent = ancestor.id === person.id;
                  return (
                    <span key={ancestor.id} className="flex items-center gap-2">
                      {idx > 0 && <span className="text-[#b0a78f]">→</span>}
                      {isCurrent ? (
                        <span className="rounded-lg bg-[#4B7A27] px-3 py-1.5 font-serif text-base font-semibold text-white">
                          {ancestor.fullName}
                        </span>
                      ) : (
                        <Link
                          to={`/member/${ancestor.id}`}
                          className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 font-serif text-base font-semibold text-stone-800 transition hover:border-[#b9cda2] hover:text-[#35571e]"
                        >
                          {ancestor.fullName}
                        </Link>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Section 4 — Genealogy Insights --------------------------------- */}
        <section className="mt-5 rounded-2xl border border-stone-200 bg-white p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">Genealogy Insights</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Stat label="Relationship to Founder" value={isFounder ? "Founder" : founderLabel} accent />
            <Stat label="Generation" value={String(person.generationLevel)} />
            <Stat label="Children" value={String(children.length)} />
            <Stat label="Siblings" value={String(siblings.length)} />
            <Stat label="Descendants" value={String(descendantCount)} />
          </div>
        </section>

        {/* Section 5 — Family Connections (vertical chain) ---------------- */}
        <section className="mt-5 rounded-2xl border border-stone-200 bg-white p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">Family Connections</p>
          <div className="mt-6 flex flex-col items-center gap-1 text-center">
            <ChainNode
              label="Father"
              to={father ? `/member/${father.id}` : undefined}
              title={father ? father.fullName : "No father recorded"}
              muted={!father}
            />
            <ChainArrow />
            <ChainNode label="This member" title={person.fullName} highlight />
            <ChainArrow />
            <ChainNode
              label="Children"
              title={
                children.length === 0
                  ? "No children recorded"
                  : children.length === 1
                    ? children[0].fullName
                    : `${children.length} children`
              }
              muted={children.length === 0}
            />
          </div>
        </section>

        {/* Section 2 — Direct Relationships ------------------------------- */}
        <h3 className="mt-8 font-serif text-2xl font-semibold text-stone-950">Direct Relationships</h3>
        <section className="mt-4 grid gap-5 lg:grid-cols-3">
          <RelationCard title="Father" count={father ? 1 : 0}>
            {father ? <RelativeRow member={father} /> : <EmptyState text="No father recorded." />}
          </RelationCard>

          <RelationCard title="Siblings" count={siblings.length}>
            {siblings.length > 0 ? (
              <div className="grid gap-3">
                {siblings.map((member) => (
                  <RelativeRow key={member.id} member={member} />
                ))}
              </div>
            ) : (
              <EmptyState text="No siblings recorded." />
            )}
          </RelationCard>

          <RelationCard title="Children" count={children.length}>
            {children.length > 0 ? (
              <div className="grid gap-3">
                {children.map((member) => (
                  <RelativeRow key={member.id} member={member} />
                ))}
              </div>
            ) : (
              <EmptyState text="No children recorded." />
            )}
          </RelationCard>
        </section>

        {/* Section 3 — Extended Relationships ----------------------------- */}
        <h3 className="mt-8 font-serif text-2xl font-semibold text-stone-950">Extended Relationships</h3>
        <section className="mt-4 grid gap-5 lg:grid-cols-2">
          <RelationCard title="Grandfather" count={grandfather ? 1 : 0}>
            {grandfather ? <RelativeRow member={grandfather} /> : <EmptyState text="No grandfather recorded." />}
          </RelationCard>

          <RelationCard title="Grandchildren" count={grandchildren.length}>
            {grandchildren.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {grandchildren.map((member) => (
                  <RelativeRow key={member.id} member={member} />
                ))}
              </div>
            ) : (
              <EmptyState text="No grandchildren recorded." />
            )}
          </RelationCard>
        </section>
      </main>
      <Footer />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Presentational helpers                                                     */
/* -------------------------------------------------------------------------- */

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-500">{label}</p>
      <p className="mt-3 font-serif text-2xl font-semibold text-stone-950">{value}</p>
    </div>
  );
}

function Small({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-[#fbf8f1] p-3 text-sm">
      <span className="font-semibold text-stone-950">{label}:</span> {value}
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={`rounded-xl border p-4 ${accent ? "border-[#cfddbc] bg-[#f1f8ea]" : "border-stone-200 bg-[#fbf8f1]"}`}>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">{label}</p>
      <p className={`mt-2 font-serif font-semibold text-stone-950 ${value.length > 6 ? "text-xl" : "text-3xl"}`}>{value}</p>
    </div>
  );
}

function RelationCard({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">{title}</p>
        {count != null && count > 0 && (
          <span className="rounded-full border border-stone-200 bg-[#fbf8f1] px-2.5 py-0.5 text-xs font-semibold text-stone-600">{count}</span>
        )}
      </div>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function RelativeRow({ member }: { member: Person }) {
  const photo = resolvePhotoUrl(member.photo);
  return (
    <Link
      to={`/member/${member.id}`}
      className="flex items-center gap-3 rounded-xl border border-stone-200 bg-[#fbf8f1] p-2.5 transition hover:border-[#b9cda2] hover:bg-white"
    >
      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-stone-200 bg-[linear-gradient(135deg,#eaf4df,#f8efe1)]">
        {photo ? (
          <img src={photo} alt={member.fullName} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center font-serif text-lg font-semibold text-[#4B7A27]">
            {member.fullName.charAt(0)}
          </div>
        )}
      </div>
      <div className="min-w-0">
        <p className="truncate font-semibold text-stone-950">{member.fullName}</p>
        <p className="mt-0.5 text-xs uppercase tracking-[0.14em] text-stone-500">Gen {member.generationLevel}</p>
      </div>
    </Link>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-dashed border-stone-300 bg-[#fbf8f1] px-4 py-5 text-center text-sm text-stone-500">
      {text}
    </div>
  );
}

function ChainNode({
  label,
  title,
  to,
  highlight,
  muted,
}: {
  label: string;
  title: string;
  to?: string;
  highlight?: boolean;
  muted?: boolean;
}) {
  const body = (
    <div
      className={`w-full max-w-sm rounded-xl border px-5 py-3 transition ${
        highlight
          ? "border-[#4B7A27] bg-[#4B7A27] text-white shadow-sm"
          : muted
            ? "border-dashed border-stone-300 bg-[#fbf8f1] text-stone-500"
            : "border-stone-200 bg-[#fbf8f1] text-stone-900 hover:border-[#b9cda2] hover:bg-white"
      }`}
    >
      <p className={`text-[11px] font-semibold uppercase tracking-[0.2em] ${highlight ? "text-[#d8e8c9]" : "text-stone-500"}`}>{label}</p>
      <p className={`mt-1 font-serif text-lg font-semibold ${highlight ? "text-white" : ""}`}>{title}</p>
    </div>
  );
  return to ? (
    <Link to={to} className="flex w-full justify-center">
      {body}
    </Link>
  ) : (
    <div className="flex w-full justify-center">{body}</div>
  );
}

function ChainArrow() {
  return <span className="text-xl text-[#b0a78f]">↓</span>;
}

export default MemberProfile;
