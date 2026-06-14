import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Filter, Search, SlidersHorizontal, X } from "lucide-react";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import { useMembers } from "../context/MembersContext";
import type { Person } from "../types/Person";
import { resolvePhotoUrl } from "../lib/api";

const fieldClass =
  "w-full rounded-xl border border-stone-300 bg-white/95 px-4 py-3 text-sm text-stone-950 outline-none transition focus:border-[#4B7A27] focus:ring-2 focus:ring-[#dcebcf]";

function Members() {
  const { members } = useMembers();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(searchParams.get("search") ?? "");
  const [advancedOpen, setAdvancedOpen] = useState(
    Boolean(searchParams.get("district") || searchParams.get("status") || searchParams.get("profession"))
  );

  const generationParam = Number(searchParams.get("gen") ?? 0);
  const genderParam = searchParams.get("gender") ?? "";
  const statusParam = searchParams.get("status") ?? "";
  const districtParam = searchParams.get("district") ?? "";
  const professionParam = searchParams.get("profession") ?? "";
  const sortParam = searchParams.get("sort") ?? "generation";

  const generations = useMemo(
    () => [...new Set(members.map((member) => member.generationLevel))].sort((a, b) => a - b),
    [members]
  );
  const districts = useMemo(
    () =>
      [...new Set(members.map((member) => member.address?.district).filter(Boolean))]
        .map(String)
        .sort((a, b) => a.localeCompare(b)),
    [members]
  );
  const professions = useMemo(
    () =>
      [...new Set(members.map((member) => member.profession).filter(Boolean))]
        .map(String)
        .sort((a, b) => a.localeCompare(b)),
    [members]
  );

  const searchableMembers = useMemo(
    () =>
      members.map((member) => {
        const father = members.find((candidate) => candidate.id === member.fatherId);
        const haystack = [
          member.fullName,
          member.profession,
          member.gender,
          member.dob,
          member.mobile,
          member.email,
          member.spouseName,
          member.extraDetails,
          member.address?.country,
          member.address?.district,
          member.address?.municipality,
          member.address?.ward,
          member.address?.tole,
          father?.fullName,
          member.isDeceased ? "deceased" : "alive",
          `generation ${member.generationLevel}`,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return { member, father, haystack };
      }),
    [members]
  );

  const filteredMembers = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return searchableMembers
      .filter(({ member, haystack }) => {
        if (query && !haystack.includes(query)) return false;
        if (generationParam && member.generationLevel !== generationParam) return false;
        if (genderParam && member.gender !== genderParam) return false;
        if (statusParam === "Alive" && member.isDeceased) return false;
        if (statusParam === "Deceased" && !member.isDeceased) return false;
        if (districtParam && member.address?.district !== districtParam) return false;
        if (professionParam && member.profession !== professionParam) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortParam === "alpha") return a.member.fullName.localeCompare(b.member.fullName);
        if (sortParam === "newest") return (b.member.dob || "").localeCompare(a.member.dob || "");
        return a.member.generationLevel - b.member.generationLevel || a.member.fullName.localeCompare(b.member.fullName);
      });
  }, [districtParam, genderParam, generationParam, professionParam, searchTerm, searchableMembers, sortParam, statusParam]);

  const livingCount = members.filter((member) => !member.isDeceased).length;
  const activeFilters = [searchTerm, generationParam ? String(generationParam) : "", genderParam, statusParam, districtParam, professionParam].filter(Boolean).length;

  function updateQuery(key: string, value: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  }

  function resetFilters() {
    setSearchTerm("");
    setSearchParams(new URLSearchParams());
  }

  return (
    <div className="min-h-screen bg-[#f7f4ef] text-stone-950">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6 lg:px-8">
        <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
          <div className="bg-[linear-gradient(135deg,#fffaf0_0%,#edf6e7_48%,#e7eef8_100%)] px-5 py-6 sm:px-7">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">Archive browser</p>
                <h1 className="mt-2 font-serif text-4xl font-semibold text-stone-950 sm:text-5xl">Members</h1>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center sm:min-w-[360px]">
                <Metric label="Total" value={members.length} />
                <Metric label="Living" value={livingCount} />
                <Metric label="Generations" value={generations.length} />
              </div>
            </div>
          </div>

          <div className="border-t border-stone-200 p-4 sm:p-5">
            <div className="grid gap-3 lg:grid-cols-[1fr_160px_150px_150px_auto]">
              <label className="relative block">
                <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
                <input
                  type="search"
                  placeholder="Search name, father, district, phone, notes..."
                  value={searchTerm}
                  onChange={(event) => {
                    setSearchTerm(event.target.value);
                    updateQuery("search", event.target.value.trim());
                  }}
                  className={`${fieldClass} pl-11`}
                />
              </label>
              <select value={generationParam || ""} onChange={(event) => updateQuery("gen", event.target.value)} className={fieldClass}>
                <option value="">All generations</option>
                {generations.map((generation) => (
                  <option key={generation} value={generation}>
                    Gen {generation}
                  </option>
                ))}
              </select>
              <select value={genderParam} onChange={(event) => updateQuery("gender", event.target.value)} className={fieldClass}>
                <option value="">All genders</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
              <select value={sortParam} onChange={(event) => updateQuery("sort", event.target.value)} className={fieldClass}>
                <option value="generation">Lineage order</option>
                <option value="alpha">Alphabetical</option>
                <option value="newest">Newest DOB</option>
              </select>
              <button
                type="button"
                onClick={() => setAdvancedOpen((value) => !value)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm font-semibold text-stone-800 transition hover:bg-stone-50"
              >
                <SlidersHorizontal size={17} />
                Advanced
              </button>
            </div>

            {advancedOpen && (
              <div className="mt-3 grid gap-3 rounded-xl border border-stone-200 bg-[#fbf8f1] p-3 md:grid-cols-3">
                <select value={statusParam} onChange={(event) => updateQuery("status", event.target.value)} className={fieldClass}>
                  <option value="">Any status</option>
                  <option value="Alive">Alive</option>
                  <option value="Deceased">Deceased</option>
                </select>
                <select value={districtParam} onChange={(event) => updateQuery("district", event.target.value)} className={fieldClass}>
                  <option value="">Any district</option>
                  {districts.map((district) => (
                    <option key={district} value={district}>
                      {district}
                    </option>
                  ))}
                </select>
                <select value={professionParam} onChange={(event) => updateQuery("profession", event.target.value)} className={fieldClass}>
                  <option value="">Any profession</option>
                  {professions.map((profession) => (
                    <option key={profession} value={profession}>
                      {profession}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="mt-4 flex flex-col gap-3 border-t border-stone-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="inline-flex items-center gap-2 text-sm text-stone-600">
                <Filter size={16} />
                Showing <span className="font-semibold text-stone-950">{filteredMembers.length}</span> of {members.length}
                {activeFilters > 0 && <span className="rounded-full bg-[#edf6e7] px-2 py-1 text-xs font-semibold text-[#35571e]">{activeFilters} filters</span>}
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-800 transition hover:bg-stone-50"
              >
                <X size={16} />
                Reset
              </button>
            </div>
          </div>
        </section>

        <section className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredMembers.map(({ member, father }) => (
            <MemberArchiveCard key={member.id} member={member} father={father} childCount={members.filter((item) => item.fatherId === member.id).length} />
          ))}

          {filteredMembers.length === 0 && (
            <div className="sm:col-span-2 xl:col-span-3 rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center">
              <p className="font-serif text-2xl font-semibold text-stone-950">No members found</p>
              <p className="mt-2 text-sm text-stone-600">Try removing a filter or searching a broader family detail.</p>
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-white/70 bg-white/70 px-3 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-500">{label}</p>
      <p className="mt-1 font-serif text-2xl font-semibold text-stone-950">{value}</p>
    </div>
  );
}

function MemberArchiveCard({ member, father, childCount }: { member: Person; father?: Person; childCount: number }) {
  return (
    <Link
      to={`/member/${member.id}`}
      className="group overflow-hidden rounded-2xl border border-stone-200 bg-white transition hover:-translate-y-0.5 hover:border-[#b9cda2] hover:shadow-[0_18px_45px_-32px_rgba(28,25,23,0.55)]"
    >
      <div className="flex gap-4 p-4">
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-[linear-gradient(135deg,#eaf4df,#f8efe1)]">
          {member.photo ? (
            <img src={resolvePhotoUrl(member.photo)} alt={member.fullName} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center font-serif text-3xl font-semibold text-[#4B7A27]">
              {member.fullName.trim().charAt(0) || "?"}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-serif text-xl font-semibold text-stone-950">{member.fullName}</p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em] text-stone-500">Generation {member.generationLevel}</p>
            </div>
            <span className="rounded-full border border-stone-200 bg-[#fbf8f1] px-2.5 py-1 text-[11px] font-semibold text-stone-700">
              {member.isDeceased ? "Deceased" : "Alive"}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-stone-600">
            <p className="truncate"><span className="font-semibold text-stone-800">Gender:</span> {member.gender}</p>
            <p className="truncate"><span className="font-semibold text-stone-800">Children:</span> {childCount}</p>
            <p className="col-span-2 truncate"><span className="font-semibold text-stone-800">Father:</span> {father?.fullName ?? "Root / unknown"}</p>
            <p className="col-span-2 truncate"><span className="font-semibold text-stone-800">Place:</span> {[member.address?.district, member.address?.municipality].filter(Boolean).join(", ") || "Not recorded"}</p>
          </div>
        </div>
      </div>
      <div className="border-t border-stone-200 bg-[#fbf8f1] px-4 py-3 text-sm text-stone-700">
        {member.profession || "Profession not recorded"}
      </div>
    </Link>
  );
}

export default Members;
