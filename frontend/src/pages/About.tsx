import { useEffect, useState } from "react";
import { BookOpen, Mail, Pencil, Phone, Shield, UserRound, Users } from "lucide-react";
import type { Contributor } from "../types/family";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import { fetchTeam, resolvePhotoUrl, type TeamMember } from "../lib/api";
import { useLang } from "../context/LanguageContext";
import { useFamily } from "../context/FamilyContext";
import { transliterateName } from "../lib/transliterate";

function initials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0] ?? "")
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function MemberCard({ member }: { member: TeamMember }) {
  const { t } = useLang();
  const photo = resolvePhotoUrl(member.photoUrl);
  const displayName = member.displayName || member.username;
  const isAdmin = member.role === "admin";

  return (
    <div className="flex flex-col items-center rounded-2xl border border-stone-200 bg-white p-6 text-center transition hover:border-[#b9cda2] hover:shadow-sm">
      {photo ? (
        <img
          src={photo}
          alt={displayName}
          className="h-24 w-24 rounded-full border-2 border-[#cfddbc] object-cover"
        />
      ) : (
        <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#cfddbc] bg-[#eef6e7] font-serif text-3xl font-semibold text-[#35571e]">
          {displayName ? initials(displayName) : <UserRound size={36} className="text-[#a8c48a]" />}
        </div>
      )}

      <span
        className={`mt-4 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
          isAdmin ? "bg-[#35571e]/10 text-[#35571e]" : "bg-stone-100 text-stone-600"
        }`}
      >
        {isAdmin ? <Shield size={12} /> : <Pencil size={12} />}
        {isAdmin ? t("Admin", "प्रशासक") : t("Editor", "सम्पादक")}
      </span>

      <h3 className="mt-3 font-serif text-xl font-semibold text-stone-950">{displayName}</h3>
      <p className="mt-0.5 text-xs text-stone-400">@{member.username}</p>

      {member.bio && (
        <p className="mt-3 text-sm leading-6 text-stone-600">{member.bio}</p>
      )}

      {(member.email || member.phone) && (
        <div className="mt-4 flex flex-col items-center gap-1.5">
          {member.email && (
            <a
              href={`mailto:${member.email}`}
              className="inline-flex items-center gap-1.5 text-xs text-[#4B7A27] transition hover:text-[#35571e]"
            >
              <Mail size={12} />
              {member.email}
            </a>
          )}
          {member.phone && (
            <a
              href={`tel:${member.phone}`}
              className="inline-flex items-center gap-1.5 text-xs text-stone-400 transition hover:text-stone-600"
            >
              <Phone size={12} />
              {member.phone}
            </a>
          )}
        </div>
      )}
    </div>
  );
}

function ContributorCard({ contributor }: { contributor: Contributor }) {
  const photo = resolvePhotoUrl(contributor.photoUrl);
  return (
    <div className="flex flex-col items-center rounded-2xl border border-stone-200 bg-white p-6 text-center transition hover:border-[#b9cda2] hover:shadow-sm">
      {photo ? (
        <img
          src={photo}
          alt={contributor.name}
          className="h-24 w-24 rounded-full border-2 border-[#e3d9bf] object-cover"
        />
      ) : (
        <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#e3d9bf] bg-[#f6f1e3] font-serif text-3xl font-semibold text-[#9a7b3f]">
          {contributor.name ? initials(contributor.name) : <BookOpen size={32} className="text-[#c7b48a]" />}
        </div>
      )}
      <h3 className="mt-4 font-serif text-xl font-semibold text-stone-950">{contributor.name}</h3>
      {contributor.role && <p className="mt-1 text-xs font-medium text-[#9a7b3f]">{contributor.role}</p>}
      {contributor.note && <p className="mt-3 text-sm leading-6 text-stone-600">{contributor.note}</p>}
    </div>
  );
}

function About() {
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const { t, lang } = useLang();
  const { family } = useFamily();

  const famName = t(family.familyName, transliterateName(family.familyName));

  useEffect(() => {
    let cancelled = false;
    fetchTeam()
      .then((data) => { if (!cancelled) setTeam(data ?? []); })
      .catch(() => undefined)
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const admins = team.filter((m) => m.role === "admin");
  const editors = team.filter((m) => m.role === "editor");
  const contributors = family.contributors ?? [];

  return (
    <div className="min-h-screen bg-[#f7f4ef] text-stone-950">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">

        {/* Hero */}
        <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
          <div className="bg-[linear-gradient(135deg,#fffaf0_0%,#edf6e7_48%,#e7eef8_100%)] px-6 py-8 sm:px-8 sm:py-10">
            <div className="flex items-center gap-2 text-[#6e7f47]">
              <Users size={16} />
              <p className="text-xs font-semibold uppercase tracking-[0.24em]">{t("The Team", "हाम्रो टिम")}</p>
            </div>
            <h1 className="mt-2 font-serif text-4xl font-semibold text-stone-950 sm:text-5xl">
              {lang === "ne"
                ? `${transliterateName(family.familyName)} अभिलेखको बारेमा`
                : `About the ${family.familyName} Archive`}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-stone-600">
              {t(
                `The ${famName} Archive is a living record maintained by a dedicated team who verify, update, and expand the family record over time.`,
                `${famName} अभिलेख एउटा जीवन्त अभिलेख हो — जुन समर्पित टिमले समय–समयमा प्रमाणित, अद्यावधिक र विस्तार गर्दैन राख्छ।`
              )}
            </p>
          </div>
        </section>

        {loading ? (
          <div className="mt-16 flex justify-center">
            <svg className="h-7 w-7 animate-spin text-[#4B7A27]" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
          </div>
        ) : (
          <>
            {admins.length > 0 && (
              <section className="mt-10">
                <div className="flex items-center gap-3">
                  <Shield size={18} className="text-[#4B7A27]" />
                  <h2 className="font-serif text-2xl font-semibold text-stone-950">{t("Administrators", "प्रशासकहरू")}</h2>
                </div>
                <p className="mt-1 text-sm text-stone-500">{t("Manage members, content, users, and site settings.", "सदस्य, सामग्री, प्रयोगकर्ता र साइट सेटिङ व्यवस्थापन गर्छन्।")}</p>
                <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {admins.map((m) => <MemberCard key={m.id} member={m} />)}
                </div>
              </section>
            )}

            {editors.length > 0 && (
              <section className="mt-10">
                <div className="flex items-center gap-3">
                  <Pencil size={18} className="text-[#4B7A27]" />
                  <h2 className="font-serif text-2xl font-semibold text-stone-950">{t("Editors", "सम्पादकहरू")}</h2>
                </div>
                <p className="mt-1 text-sm text-stone-500">{t("Add and update member records, family events, and news.", "सदस्य अभिलेख, पारिवारिक कार्यक्रम र समाचार थप्छन् र अद्यावधिक गर्छन्।")}</p>
                <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {editors.map((m) => <MemberCard key={m.id} member={m} />)}
                </div>
              </section>
            )}

            {contributors.length > 0 && (
              <section className="mt-10">
                <div className="flex items-center gap-3">
                  <BookOpen size={18} className="text-[#9a7b3f]" />
                  <h2 className="font-serif text-2xl font-semibold text-stone-950">{t("Previous Contributors", "विगतका योगदानकर्ताहरू")}</h2>
                </div>
                <p className="mt-1 text-sm text-stone-500">{t("Elders, authors, and record keepers whose work this archive builds upon.", "जसको काममा यो अभिलेख आधारित छ — ती बुजुर्ग, लेखक र अभिलेख संरक्षकहरू।")}</p>
                <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {contributors.map((c) => <ContributorCard key={c.id} contributor={c} />)}
                </div>
              </section>
            )}

            {team.length === 0 && contributors.length === 0 && (
              <div className="mt-16 rounded-2xl border border-dashed border-stone-300 bg-white py-16 text-center">
                <Users size={36} className="mx-auto text-stone-300" />
                <p className="mt-4 font-serif text-xl font-semibold text-stone-400">{t("No team members yet", "अझै कुनै टिम सदस्य छैन")}</p>
                <p className="mt-2 text-sm text-stone-400">{t("Admins can add photos and bios from the Users & Access panel.", "प्रशासकहरूले Users & Access प्यानलबाट फोटो र परिचय थप्न सक्छन्।")}</p>
              </div>
            )}

            {family.description && (
              <section className="mt-10 rounded-2xl border border-stone-200 bg-white px-6 py-8 sm:px-8">
                <h2 className="font-serif text-2xl font-semibold text-stone-950">{t("About this Archive", "यस अभिलेखको बारेमा")}</h2>
                <p className="mt-3 text-sm leading-7 text-stone-600">{family.description}</p>
              </section>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default About;
