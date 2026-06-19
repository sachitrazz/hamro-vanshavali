import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { ReactNode } from "react";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import { useMembers } from "../context/MembersContext";
import { resolvePhotoUrl } from "../lib/api";
import type { Person } from "../types/person";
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
import { useVisibility } from "../context/FamilyContext";
import { buildTimeline } from "../lib/timeline";
import Timeline from "../components/Timeline";
import { adToBs, BS_MONTHS } from "../lib/nepali-date";
import { useLang } from "../context/LanguageContext";

function MemberProfile() {
  const { id } = useParams();
  const { members } = useMembers();
  const { canShow, isAuthenticated } = useVisibility();
  const { t, memberName, memberProfession, district } = useLang();
  const memberId = Number(id);

  const index = useMemo(() => buildFamilyIndex(members), [members]);
  const person = useMemo(() => index.byId.get(memberId), [index, memberId]);

  const relations = useMemo(() => {
    if (!person) return null;
    const lineagePath = getLineagePath(index, person);
    const founder = lineagePath[0];
    const distance = lineagePath.length - 1;
    const children = getChildren(index, person);
    return {
      lineagePath,
      founder,
      distance,
      isFounder: person.fatherId == null,
      founderLabel: describeFounderDistance(distance, person.gender),
      father: getFather(index, person),
      siblings: getSiblings(index, person),
      children,
      grandfather: getGrandfather(index, person),
      grandchildren: getGrandchildren(index, person),
      descendantCount: getDescendantCount(index, person),
      timeline: buildTimeline(person, children, { hideDates: !canShow("showDob") }),
    };
  }, [index, person, canShow]);

  if (!person || !relations) {
    return (
      <div className="min-h-screen bg-[#f7f4ef] text-stone-950">
        <Navbar />
        <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">{t("Member not found", "सदस्य भेटिएन")}</p>
            <h1 className="mt-3 font-serif text-3xl font-semibold">{t("No record exists for this profile.", "यो प्रोफाइलको कुनै रेकर्ड छैन।")}</h1>
            <Link to="/members" className="mt-6 inline-flex rounded-xl bg-stone-950 px-5 py-3 text-sm font-semibold text-white">
              {t("Return to archive", "अभिलेखमा फर्कनुहोस्")}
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
    timeline,
  } = relations;

  const displayName = memberName(person);
  const displayProfession = memberProfession(person);
  const displayDistrict = district(person.address?.district);

  return (
    <div className="min-h-screen bg-[#f7f4ef] text-stone-950">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 pb-12 pt-6 sm:px-6 lg:px-8">
        {/* Hero */}
        <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
          <div className="h-2 bg-[linear-gradient(90deg,#4B7A27,#d6a14a,#6f8fb8)]" />
          <div className="grid gap-6 p-5 md:grid-cols-[140px_1fr_auto] md:items-center">
            {canShow("showPhotos") && (
              <div className="h-32 w-32 overflow-hidden rounded-2xl border border-stone-200 bg-[linear-gradient(135deg,#eaf4df,#f8efe1)]">
                {person.photo ? (
                  <img src={resolvePhotoUrl(person.photo)} alt={displayName} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center font-serif text-5xl font-semibold text-[#4B7A27]">
                    {displayName.charAt(0)}
                  </div>
                )}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {canShow("showGeneration") && (
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">{t("Generation", "पुस्ता")} {person.generationLevel}</p>
                )}
                {canShow("showGeneration") && (
                  <span className="text-stone-300">·</span>
                )}
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#9a7b3f]">
                  {isFounder ? t("Family Founder", "वंशका मूल पूर्वज") : founderLabel}
                </p>
              </div>
              <h1 className="mt-2 font-serif text-4xl font-semibold">{displayName}</h1>
              {person.nameNe && displayName !== person.nameNe && (
                <p className="mt-0.5 text-sm text-stone-400">{person.nameNe}</p>
              )}
              {canShow("showProfession") && displayProfession && <p className="mt-1 text-sm text-stone-500">{displayProfession}</p>}
            </div>
            {canShow("showDeceasedStatus") && (
              <span className="rounded-full border border-stone-200 bg-[#fbf8f1] px-4 py-2 text-sm font-semibold text-stone-700">
                {person.isDeceased ? t("Deceased", "दिवंगत") : t("Living", "जीवित")}
              </span>
            )}
          </div>
        </section>

        {/* Personal information */}
        <section className="mt-5 grid gap-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {canShow("showProfession") && <Info label={t("Profession", "पेशा")} value={displayProfession || t("Not recorded", "उल्लेख छैन")} />}
            <Info label={t("Marital status", "वैवाहिक अवस्था")} value={person.maritalStatus ?? t("Unknown", "अज्ञात")} />
            {canShow("showDob") && <DateInfo label={t("Date of birth", "जन्म मिति")} date={person.dob} />}
            <Info label={t("Spouse", "जीवनसाथी")} value={person.spouseName ?? t("Not recorded", "उल्लेख छैन")} />
          </div>

          {(person.marriageDate || person.dateOfDeath) && canShow("showDob") && (
            <div className="grid gap-4 sm:grid-cols-2">
              {person.marriageDate && <DateInfo label={t("Marriage date", "विवाह मिति")} date={person.marriageDate} />}
              {person.dateOfDeath && <DateInfo label={t("Date of death", "मृत्यु मिति")} date={person.dateOfDeath} />}
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-2">
            {canShow("showAddress") && (
              <div className="rounded-2xl border border-stone-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">{t("Address", "ठेगाना")}</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Small label={t("Country", "देश")} value={person.address.country ?? "Nepal"} />
                  <Small label={t("District", "जिल्ला")} value={displayDistrict || t("Unknown", "अज्ञात")} />
                  <Small label={t("Municipality", "नगरपालिका")} value={person.address.municipality || t("Unknown", "अज्ञात")} />
                  <Small label={t("Ward", "वडा")} value={String(person.address.ward ?? t("Unknown", "अज्ञात"))} />
                  <Small label={t("Tole", "टोल")} value={person.address.tole ?? t("Not listed", "उल्लेख छैन")} />
                </div>
              </div>
            )}

            {canShow("showContact") ? (
              <div className="rounded-2xl border border-stone-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">{t("Contact", "सम्पर्क")}</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Small label={t("Mobile", "मोबाइल")} value={person.mobile ?? t("Not listed", "उल्लेख छैन")} />
                  <Small label={t("Email", "इमेल")} value={person.email ?? t("Not listed", "उल्लेख छैन")} />
                </div>
              </div>
            ) : (
              !isAuthenticated && (
                <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">{t("Contact", "सम्पर्क")}</p>
                  <p className="mt-3 text-sm text-stone-500">{t("Contact details are private. Sign in as an admin or editor to view them.", "सम्पर्क विवरण निजी छ। हेर्न प्रशासकको रूपमा साइन इन गर्नुहोस्।")}</p>
                </div>
              )
            )}
          </div>

          {person.extraDetails && person.extraDetails.trim() && (
            <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
              <div className="h-1 bg-[linear-gradient(90deg,#4B7A27,#d6a14a,#6f8fb8)]" />
              <div className="p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">{t("Life & Story", "जीवन र कथा")}</p>
                <p className="mt-4 whitespace-pre-line font-serif text-lg leading-8 text-stone-800">{person.extraDetails}</p>
              </div>
            </div>
          )}

          {canShow("showPhotos") && person.photos && person.photos.length > 0 && (
            <PhotoGallery photos={person.photos} name={displayName} />
          )}
        </section>

        {/* Timeline */}
        {canShow("showTimeline") && timeline.length > 0 && (
          <>
            <div className="mt-10 flex items-center gap-4">
              <span className="h-px flex-1 bg-stone-200" />
              <p className="font-serif text-sm uppercase tracking-[0.3em] text-stone-400">{t("Life Events", "जीवन घटनाहरू")}</p>
              <span className="h-px flex-1 bg-stone-200" />
            </div>
            <section className="mt-6 overflow-hidden rounded-2xl border border-stone-200 bg-white p-6">
              <p className="mb-5 text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">{t("Timeline", "समयरेखा")}</p>
              <Timeline events={timeline} />
            </section>
          </>
        )}

        {/* RELATIONSHIP ENGINE */}
        <div className="mt-10 flex items-center gap-4">
          <span className="h-px flex-1 bg-stone-200" />
          <p className="font-serif text-sm uppercase tracking-[0.3em] text-stone-400">{t("Genealogy", "वंशावली")}</p>
          <span className="h-px flex-1 bg-stone-200" />
        </div>

        {canShow("showRelationshipInsights") && (
          <section className="mt-6 overflow-hidden rounded-2xl border border-stone-200 bg-[linear-gradient(180deg,#ffffff,#fbf8f1)]">
            <div className="h-1 bg-[linear-gradient(90deg,#4B7A27,#d6a14a,#6f8fb8)]" />
            <div className="grid gap-8 p-7 lg:grid-cols-[280px_1fr] lg:items-center">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">{t("Lineage Position", "वंश स्थान")}</p>
                <h2 className="mt-3 font-serif text-4xl font-semibold leading-tight text-stone-950">
                  {isFounder ? t("Founder", "मूल पूर्वज") : founderLabel}
                </h2>
                {!isFounder && founder && (
                  <p className="mt-2 text-stone-600">
                    {t("of", "को")} <span className="font-serif text-lg font-semibold text-stone-900">{memberName(founder)}</span>
                  </p>
                )}
                {isFounder && (
                  <p className="mt-2 text-stone-600">{t("The root ancestor of this archive.", "यस अभिलेखको मूल पूर्वज।")}</p>
                )}
              </div>

              <div className="lg:border-l lg:border-stone-200 lg:pl-8">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">{t("Lineage Path", "वंश मार्ग")}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-2">
                  {lineagePath.map((ancestor, idx) => {
                    const isCurrent = ancestor.id === person.id;
                    return (
                      <span key={ancestor.id} className="flex items-center gap-2">
                        {idx > 0 && <span className="text-[#b0a78f]">→</span>}
                        {isCurrent ? (
                          <span className="rounded-lg bg-[#4B7A27] px-3 py-1.5 font-serif text-base font-semibold text-white">
                            {memberName(ancestor)}
                          </span>
                        ) : (
                          <Link
                            to={`/member/${ancestor.id}`}
                            className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 font-serif text-base font-semibold text-stone-800 transition hover:border-[#b9cda2] hover:text-[#35571e]"
                          >
                            {memberName(ancestor)}
                          </Link>
                        )}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        )}

        {canShow("showRelationshipInsights") && (
          <section className="mt-5 rounded-2xl border border-stone-200 bg-white p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">{t("Genealogy Insights", "वंश अन्तरदृष्टि")}</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {canShow("showGeneration") && <Stat label={t("Generation", "पुस्ता")} value={String(person.generationLevel)} accent />}
              <Stat label={t("Children", "सन्तान")} value={String(children.length)} />
              <Stat label={t("Siblings", "दाजुभाइ/दिदीबहिनी")} value={String(siblings.length)} />
              <Stat label={t("Descendants", "सन्तति")} value={String(descendantCount)} />
            </div>
          </section>
        )}

        {/* Relationships */}
        <h3 className="mt-8 font-serif text-2xl font-semibold text-stone-950">{t("Relationships", "सम्बन्धहरू")}</h3>
        <section className="mt-4 grid gap-5 lg:grid-cols-3">
          <RelationCard title={t("Father", "बुबा")} count={father ? 1 : 0}>
            {father ? <RelativeRow member={father} /> : <EmptyState text={t("No father recorded.", "बुबाको रेकर्ड छैन।")} />}
          </RelationCard>

          <RelationCard title={t("Siblings", "दाजुभाइ/दिदीबहिनी")} count={siblings.length}>
            {siblings.length > 0 ? (
              <div className="grid gap-3">
                {siblings.map((member) => (
                  <RelativeRow key={member.id} member={member} />
                ))}
              </div>
            ) : (
              <EmptyState text={t("No siblings recorded.", "दाजुभाइ/दिदीबहिनीको रेकर्ड छैन।")} />
            )}
          </RelationCard>

          <RelationCard title={t("Children", "सन्तान")} count={children.length}>
            {children.length > 0 ? (
              <div className="grid gap-3">
                {children.map((member) => (
                  <RelativeRow key={member.id} member={member} />
                ))}
              </div>
            ) : (
              <EmptyState text={t("No children recorded.", "सन्तानको रेकर्ड छैन।")} />
            )}
          </RelationCard>
        </section>

        <section className="mt-5 grid gap-5 lg:grid-cols-2">
          <RelationCard title={t("Grandfather", "बाजे")} count={grandfather ? 1 : 0}>
            {grandfather ? <RelativeRow member={grandfather} /> : <EmptyState text={t("No grandfather recorded.", "बाजेको रेकर्ड छैन।")} />}
          </RelationCard>

          <RelationCard title={t("Grandchildren", "नातिनातिना")} count={grandchildren.length}>
            {grandchildren.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {grandchildren.map((member) => (
                  <RelativeRow key={member.id} member={member} />
                ))}
              </div>
            ) : (
              <EmptyState text={t("No grandchildren recorded.", "नातिनातिनाको रेकर्ड छैन।")} />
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

function DateInfo({ label, date }: { label: string; date?: string }) {
  const bs = date ? adToBs(date) : null;
  const bsLabel = bs ? `${bs.day} ${BS_MONTHS[bs.month - 1]} ${bs.year} BS` : null;
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-500">{label}</p>
      {date ? (
        <>
          <p className="mt-3 font-serif text-xl font-semibold text-stone-950">{bsLabel ?? date}</p>
          {bsLabel && <p className="mt-1 text-xs text-stone-400">{date} AD</p>}
        </>
      ) : (
        <p className="mt-3 font-serif text-xl font-semibold text-stone-950">Unknown</p>
      )}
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
  const { memberName } = useLang();
  const photo = resolvePhotoUrl(member.photo);
  const displayName = memberName(member);
  return (
    <Link
      to={`/member/${member.id}`}
      className="flex items-center gap-3 rounded-xl border border-stone-200 bg-[#fbf8f1] p-2.5 transition hover:border-[#b9cda2] hover:bg-white"
    >
      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-stone-200 bg-[linear-gradient(135deg,#eaf4df,#f8efe1)]">
        {photo ? (
          <img src={photo} alt={displayName} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center font-serif text-lg font-semibold text-[#4B7A27]">
            {displayName.charAt(0)}
          </div>
        )}
      </div>
      <div className="min-w-0">
        <p className="truncate font-semibold text-stone-950">{displayName}</p>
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

function PhotoGallery({ photos, name }: { photos: string[]; name: string }) {
  const [lightbox, setLightbox] = useState<string | null>(null);
  return (
    <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">Photo Gallery</p>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {photos.map((url, idx) => (
          <button
            key={url}
            type="button"
            onClick={() => setLightbox(resolvePhotoUrl(url) ?? null)}
            className="aspect-square overflow-hidden rounded-xl border border-stone-200 bg-[#fbf8f1] transition hover:scale-[1.02] hover:shadow-md"
          >
            <img src={resolvePhotoUrl(url)} alt={`${name} photo ${idx + 1}`} className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/80 p-4"
          onClick={() => setLightbox(null)}
        >
          <img src={lightbox} alt={name} className="max-h-[90vh] max-w-[90vw] rounded-2xl object-contain shadow-2xl" />
        </div>
      )}
    </div>
  );
}

export default MemberProfile;
