import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, NavLink, Route, Routes, useNavigate, useParams } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Contact,
  Crown,
  Download,
  FileClock,
  GitBranch,
  Heart,
  Home,
  IdCard,
  KeyRound,
  Layers,
  LayoutDashboard,
  Menu,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import Select, { type StylesConfig } from "react-select";
import type { Person } from "../types/person";
import type { Contributor, Family, HeroSlide } from "../types/family";
import { useMembers } from "../context/MembersContext";
import { family as defaultFamily } from "../data/FamilyData";
import countries from "../data/countries";
import { nepalDistricts, nepalLocalLevels } from "../data/nepal";
import { useAuth } from "../context/AuthContext";
import {
  saveFamily,
  fetchFamily,
  uploadPhoto,
  validateImageUpload,
  resolvePhotoUrl,
  fetchUsers,
  createUser,
  updateUser,
  deleteUser,
  changePassword,
  downloadBackup,
  restoreBackup,
  fetchAuditLog,
  clearAuditLog,
  type AuthUser,
  type AuditEntry,
} from "../lib/api";
import { familyArchiveName, readStoredFamily } from "../lib/family";
import { buildFamilyIndex, getDescendantCount } from "../lib/relationships";

type FatherOption = { value: number; label: string };
type ImportRow = {
  fullName: string;
  gender: string;
  fatherName: string;
  profession?: string;
  district?: string;
  municipality?: string;
  ward?: string;
  dob?: string;
  status?: string;
  __line?: number;
};

const inputClass =
  "w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-[15px] text-stone-950 outline-none transition focus:border-[#4B7A27] focus:ring-2 focus:ring-[#dcebcf]";
const selectClass =
  "w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-[15px] text-stone-950 outline-none transition focus:border-[#4B7A27] focus:ring-2 focus:ring-[#dcebcf]";
const cardClass = "rounded-lg border border-stone-200 bg-white";

const selectStyles: StylesConfig<FatherOption, false> = {
  control: (base, state) => ({
    ...base,
    borderRadius: 12,
    minHeight: 50,
    borderColor: state.isFocused ? "#4B7A27" : "#d6d3d1",
    boxShadow: state.isFocused ? "0 0 0 2px #dcebcf" : "none",
    "&:hover": { borderColor: "#4B7A27" },
  }),
  option: (base, { isFocused, isSelected }) => ({
    ...base,
    backgroundColor: isSelected ? "#4B7A27" : isFocused ? "#eef6e7" : "white",
    color: isSelected ? "white" : "#1c1917",
    cursor: "pointer",
  }),
  menu: (base) => ({
    ...base,
    borderRadius: 12,
    overflow: "hidden",
  }),
};

type NavItem = { label: string; to: string; icon: typeof LayoutDashboard; adminOnly: boolean };
type NavSection = { heading: string; items: NavItem[] };

const navSections: NavSection[] = [
  {
    heading: "Overview",
    items: [{ label: "Dashboard", to: "/admin/dashboard", icon: LayoutDashboard, adminOnly: false }],
  },
  {
    heading: "Archive",
    items: [
      { label: "Members", to: "/admin/members", icon: Users, adminOnly: false },
      { label: "Branches", to: "/admin/branches", icon: GitBranch, adminOnly: true },
    ],
  },
  {
    heading: "Administration",
    items: [
      { label: "Users & Access", to: "/admin/users", icon: ShieldCheck, adminOnly: true },
      { label: "About Page", to: "/admin/about", icon: Contact, adminOnly: true },
      { label: "Settings", to: "/admin/settings", icon: Settings, adminOnly: true },
    ],
  },
  {
    heading: "System",
    items: [
      { label: "Backup & Restore", to: "/admin/backups", icon: Download, adminOnly: true },
      { label: "Audit Logs", to: "/admin/audit", icon: FileClock, adminOnly: true },
    ],
  },
];

function Admin() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { logout, user, isAdmin } = useAuth();
  const { isSyncing, syncError } = useMembers();
  const family = readStoredFamily();
  const visibleSections = navSections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => isAdmin || !item.adminOnly),
    }))
    .filter((section) => section.items.length > 0);

  return (
    <div className="min-h-screen bg-[#f6f1e8] text-stone-950">
      <div className="flex min-h-screen">
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-72 border-r border-stone-200 bg-[#fffdf8] transition-transform lg:static lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between border-b border-stone-200 px-6 py-5">
              <Link to="/" className="min-w-0">
                <p className="font-serif text-2xl font-semibold text-stone-950">{familyArchiveName(family)}</p>
                <p className="text-xs uppercase tracking-[0.22em] text-[#6e7f47]">Admin</p>
              </Link>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg border border-stone-200 p-2 lg:hidden"
                aria-label="Close navigation"
              >
                <X size={18} />
              </button>
            </div>

            <nav className="flex-1 space-y-5 overflow-y-auto px-4 py-5">
              {visibleSections.map((section) => (
                <div key={section.heading} className="space-y-1">
                  <p className="px-4 pb-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-400">
                    {section.heading}
                  </p>
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition ${
                            isActive
                              ? "border border-[#cfddbc] bg-[#eef6e7] text-[#35571e]"
                              : "text-stone-700 hover:bg-stone-100 hover:text-stone-950"
                          }`
                        }
                      >
                        <Icon size={18} />
                        {item.label}
                      </NavLink>
                    );
                  })}
                </div>
              ))}
            </nav>

            <div className="border-t border-stone-200 p-4">
              <Link
                to="/"
                className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-stone-700 hover:bg-stone-100"
              >
                <Home size={18} />
                Public Site
              </Link>
            </div>
          </div>
        </aside>

        {sidebarOpen && (
          <button
            type="button"
            className="fixed inset-0 z-30 bg-stone-950/25 lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation overlay"
          />
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-stone-200 bg-[#fffdf8]/95 backdrop-blur">
            <div className="flex h-16 items-center justify-between px-5 lg:px-8">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  className="rounded-lg border border-stone-200 p-2 lg:hidden"
                  aria-label="Open navigation"
                >
                  <Menu size={20} />
                </button>
                <div>
                  <p className="font-serif text-xl font-semibold text-stone-950">Admin Console</p>
                  <p className="hidden text-sm text-stone-500 sm:block">{syncError || (isSyncing ? "Syncing database..." : "Database connected")}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {user && (
                  <div className="mr-1 hidden text-right sm:block">
                    <p className="text-sm font-semibold leading-tight text-stone-900">{user.username}</p>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e7f47]">{user.role}</p>
                  </div>
                )}
                <Link
                  to="/admin/members/new"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#4B7A27] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3d651f]"
                >
                  <Plus size={17} />
                  Add Member
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-800"
                >
                  Logout
                </button>
              </div>
            </div>
          </header>

          <main className="flex-1 px-5 py-6 lg:px-8 lg:py-8">
            <Routes>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="members" element={<AdminMembers />} />
              <Route path="members/new" element={<MemberForm />} />
              <Route path="members/:id/edit" element={<MemberForm />} />
              <Route path="import" element={<ImportMembers />} />
              <Route path="exports" element={<ExportData />} />
              <Route path="branches" element={<AdminOnly><Branches /></AdminOnly>} />
              <Route path="users" element={<AdminOnly><UsersPage /></AdminOnly>} />
              <Route path="about" element={<AdminOnly><AboutPage /></AdminOnly>} />
              <Route path="backups" element={<AdminOnly><BackupsPage /></AdminOnly>} />
              <Route path="audit" element={<AdminOnly><AuditLogsPage /></AdminOnly>} />
              <Route path="settings" element={<AdminOnly><SettingsPage /></AdminOnly>} />
              <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </div>
  );
}

function PageTitle({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">{eyebrow}</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-stone-950 md:text-5xl">{title}</h1>
      </div>
      {children}
    </div>
  );
}

function AdminDashboard() {
  const { members } = useMembers();
  const { isAdmin } = useAuth();
  const family = readStoredFamily();
  const index = useMemo(() => buildFamilyIndex(members), [members]);

  const rootFather = members.find((member) => member.fatherId == null);
  const deceased = members.filter((member) => member.isDeceased).length;
  const living = members.length - deceased;
  const males = members.filter((member) => member.gender === "Male").length;
  const females = members.length - males;
  const generations = Math.max(0, ...members.map((member) => member.generationLevel));
  const branchCount = members.filter((member) => members.some((child) => child.fatherId === member.id)).length;
  const recent = [...members].sort((a, b) => b.id - a.id).slice(0, 5);
  const total = Math.max(1, members.length);
  const founderDescendants = rootFather ? getDescendantCount(index, rootFather) : 0;

  const stats = [
    { label: "Total Members", value: members.length, icon: Users },
    { label: "Living Members", value: living, icon: Heart },
    { label: "Deceased Members", value: deceased, icon: Users },
    { label: "Total Branches", value: branchCount, icon: GitBranch },
    { label: "Total Generations", value: generations, icon: Layers },
  ];

  const quickActions = [
    { label: "Add Member", description: "Create a new record", icon: UserPlus, to: "/admin/members/new", adminOnly: false },
    { label: "Manage Branches", description: "Review lineage branches", icon: GitBranch, to: "/admin/branches", adminOnly: true },
    { label: "Import Members", description: "Bulk add from CSV", icon: Upload, to: "/admin/import", adminOnly: false },
    { label: "Manage Users", description: "Roles and access", icon: ShieldCheck, to: "/admin/users", adminOnly: true },
    { label: "Settings", description: "Archive identity & contact", icon: Settings, to: "/admin/settings", adminOnly: true },
  ].filter((action) => isAdmin || !action.adminOnly);

  const health = [
    { label: "Root ancestor defined", ok: Boolean(rootFather) },
    { label: "Family description", ok: Boolean(family?.description?.trim()) },
    { label: "Archive name set", ok: Boolean(family?.familyName?.trim()) && family.familyName !== "FamilyName" },
    { label: "Members recorded", ok: members.length > 0 },
  ];

  return (
    <>
      {/* Hero */}
      <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
        <div className="bg-[linear-gradient(135deg,#fffaf0_0%,#edf6e7_48%,#e8f0fb_100%)] px-6 py-7 sm:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">Overview</p>
          <h1 className="mt-2 font-serif text-4xl font-semibold text-stone-950 sm:text-5xl">{familyArchiveName(family)}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-stone-600">
            {family?.description || "A living archive of family records, branches, portraits, and stories."}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              to="/admin/members"
              className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white/90 px-4 py-2.5 text-sm font-semibold text-stone-800 transition hover:bg-white"
            >
              <Users size={16} />
              Manage Members
            </Link>
            <Link
              to="/tree"
              className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white/90 px-4 py-2.5 text-sm font-semibold text-stone-800 transition hover:bg-white"
            >
              <GitBranch size={16} />
              View Family Tree
            </Link>
          </div>
        </div>
      </section>

      {/* Stat tiles */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className={`${cardClass} p-5`}>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#cfddbc] bg-[#eef6e7] text-[#4B7A27]">
              <Icon size={18} />
            </span>
            <p className="mt-4 font-serif text-4xl font-semibold text-stone-950">{value}</p>
            <p className="mt-1 text-sm font-medium text-stone-500">{label}</p>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div className="mt-5">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">Quick Actions</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {quickActions.map(({ label, description, icon: Icon, to }) => (
            <Link
              key={label}
              to={to}
              className={`${cardClass} group flex items-start gap-3 p-5 transition hover:border-[#b9cda2] hover:bg-[#fbf8f1]`}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#cfddbc] bg-[#eef6e7] text-[#4B7A27]">
                <Icon size={18} />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-stone-950">{label}</span>
                <span className="mt-0.5 block text-xs text-stone-500">{description}</span>
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* Founder spotlight + composition */}
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.15fr_1fr]">
        <div className={`${cardClass} overflow-hidden`}>
          <div className="h-1.5 bg-[linear-gradient(90deg,#4B7A27,#d6a14a,#6f8fb8)]" />
          <div className="p-6">
            <div className="flex items-center gap-2 text-[#9a7b3f]">
              <Crown size={16} />
              <p className="text-xs font-semibold uppercase tracking-[0.24em]">Root Father</p>
            </div>
            {rootFather ? (
              <>
                <div className="mt-4 flex items-center gap-4">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-stone-200 bg-[linear-gradient(135deg,#eaf4df,#f8efe1)]">
                    {rootFather.photo ? (
                      <img src={resolvePhotoUrl(rootFather.photo)} alt={rootFather.fullName} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center font-serif text-3xl font-semibold text-[#4B7A27]">
                        {rootFather.fullName.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-serif text-2xl font-semibold text-stone-950">{rootFather.fullName}</p>
                    <p className="mt-1 text-sm text-stone-500">{rootFather.profession || "Founder of the lineage"}</p>
                    <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                      <span className="rounded-full border border-stone-200 bg-[#fbf8f1] px-3 py-1 text-stone-700">{founderDescendants} descendants</span>
                      <span className="rounded-full border border-stone-200 bg-[#fbf8f1] px-3 py-1 text-stone-700">{generations} generations</span>
                    </div>
                  </div>
                </div>
                <Link
                  to={`/member/${rootFather.id}`}
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#35571e] hover:underline"
                >
                  View profile
                  <ArrowRight size={15} />
                </Link>
              </>
            ) : (
              <p className="mt-4 text-stone-600">No root father has been defined yet.</p>
            )}
          </div>
        </div>

        <div className={`${cardClass} p-6`}>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">Composition</p>
          <div className="mt-5 space-y-5">
            <Breakdown
              label="Gender"
              total={total}
              left={{ name: "Male", value: males, color: "#4B7A27" }}
              right={{ name: "Female", value: females, color: "#6f8fb8" }}
            />
            <Breakdown
              label="Status"
              total={total}
              left={{ name: "Living", value: living, color: "#4B7A27" }}
              right={{ name: "Deceased", value: deceased, color: "#a8a29e" }}
            />
          </div>
        </div>
      </div>

      {/* Archive health */}
      <div className={`${cardClass} mt-5 p-6`}>
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">Archive Health</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {health.map((check) => (
            <div
              key={check.label}
              className="flex items-center justify-between rounded-lg border border-stone-200 bg-[#fbf8f1] px-4 py-3"
            >
              <span className="text-sm font-medium text-stone-700">{check.label}</span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  check.ok ? "bg-[#eef6e7] text-[#35571e]" : "bg-amber-50 text-amber-700"
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${check.ok ? "bg-[#4B7A27]" : "bg-amber-500"}`} />
                {check.ok ? "OK" : "Needs attention"}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Recently added */}
      <div className={`${cardClass} mt-5`}>
        <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4">
          <p className="font-serif text-xl font-semibold text-stone-950">Recently Added</p>
          <Link to="/admin/members" className="text-sm font-semibold text-[#35571e] hover:underline">
            View all
          </Link>
        </div>
        {recent.length > 0 ? (
          <ul className="divide-y divide-stone-100">
            {recent.map((member) => (
              <li key={member.id}>
                <Link to={`/admin/members/${member.id}/edit`} className="flex items-center gap-4 px-6 py-3.5 transition hover:bg-[#fbf8f1]">
                  <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-[linear-gradient(135deg,#eaf4df,#f8efe1)]">
                    {member.photo ? (
                      <img src={resolvePhotoUrl(member.photo)} alt={member.fullName} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center font-serif text-lg font-semibold text-[#4B7A27]">
                        {member.fullName.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-stone-950">{member.fullName}</p>
                    <p className="text-xs text-stone-500">{member.profession || (member.fatherId == null ? "Root Father" : "Member")}</p>
                  </div>
                  <span className="rounded-full border border-stone-200 bg-[#fbf8f1] px-3 py-1 text-xs font-semibold text-stone-600">
                    Gen {member.generationLevel}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-6 py-8 text-center text-sm text-stone-500">No members yet.</p>
        )}
      </div>
    </>
  );
}

function Breakdown({
  label,
  total,
  left,
  right,
}: {
  label: string;
  total: number;
  left: { name: string; value: number; color: string };
  right: { name: string; value: number; color: string };
}) {
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold text-stone-700">{label}</span>
        <span className="text-stone-500">{left.value + right.value} total</span>
      </div>
      <div className="mt-2 flex h-3 overflow-hidden rounded-full bg-stone-100">
        <div style={{ width: `${(left.value / total) * 100}%`, backgroundColor: left.color }} />
        <div style={{ width: `${(right.value / total) * 100}%`, backgroundColor: right.color }} />
      </div>
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-stone-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: left.color }} />
          {left.name} · {left.value}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: right.color }} />
          {right.name} · {right.value}
        </span>
      </div>
    </div>
  );
}

function AdminMembers() {
  const { members, deleteMember, deleteMembers } = useMembers();
  const [search, setSearch] = useState("");
  const [generationFilter, setGenerationFilter] = useState("All");
  const [genderFilter, setGenderFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const generations = Array.from(new Set(members.map((member) => member.generationLevel))).sort((a, b) => a - b);
  const filteredMembers = members.filter((member) => {
    const matchesSearch = member.fullName.toLowerCase().includes(search.toLowerCase());
    const matchesGeneration = generationFilter === "All" || member.generationLevel === Number(generationFilter);
    const matchesGender = genderFilter === "All" || member.gender === genderFilter;
    const status = member.isDeceased ? "Deceased" : "Alive";
    const matchesStatus = statusFilter === "All" || status === statusFilter;
    return matchesSearch && matchesGeneration && matchesGender && matchesStatus;
  });

  const allVisibleSelected = filteredMembers.length > 0 && filteredMembers.every((member) => selectedIds.includes(member.id));

  function canDeleteMember(memberId: number): { canDelete: boolean; reason?: string } {
    const member = members.find((item) => item.id === memberId);
    if (!member) return { canDelete: false, reason: "Member not found" };
    if (member.fatherId == null) return { canDelete: false, reason: "Root father cannot be deleted" };
    if (members.some((item) => item.fatherId === memberId)) {
      return { canDelete: false, reason: "Cannot delete member with children or descendants" };
    }
    return { canDelete: true };
  }

  function handleDeleteMember(memberId: number) {
    const { canDelete, reason } = canDeleteMember(memberId);
    if (!canDelete) {
      alert(`Cannot delete: ${reason}`);
      return;
    }
    const member = members.find((item) => item.id === memberId);
    if (!member || !window.confirm(`Delete ${member.fullName}? This action cannot be undone.`)) return;
    deleteMember(memberId);
    setSelectedIds((current) => current.filter((id) => id !== memberId));
  }

  function handleBulkDelete() {
    const blocked = selectedIds
      .map((id) => ({ id, result: canDeleteMember(id) }))
      .filter((item) => !item.result.canDelete);
    if (blocked.length > 0) {
      alert("Some selected members cannot be deleted because they are root or have children.");
      return;
    }
    if (!window.confirm(`Delete ${selectedIds.length} selected members? This action cannot be undone.`)) return;
    deleteMembers(selectedIds).catch((err) => {
      alert(err instanceof Error ? err.message : "Failed to delete members.");
    });
    setSelectedIds([]);
  }

  return (
    <>
      <PageTitle eyebrow="Records" title="Members">
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/members/new" className="inline-flex items-center gap-2 rounded-lg bg-[#4B7A27] px-4 py-3 text-sm font-semibold text-white">
            <Plus size={17} />
            Add Member
          </Link>
          <Link to="/admin/import" className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-3 text-sm font-semibold text-stone-800">
            <Upload size={17} />
            Import
          </Link>
          <button
            type="button"
            onClick={() => exportMembers(filteredMembers.length > 0 ? filteredMembers : members, members)}
            className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-3 text-sm font-semibold text-stone-800"
          >
            <Download size={17} />
            Export
          </button>
        </div>
      </PageTitle>

      <div className={`${cardClass} overflow-hidden`}>
        <div className="border-b border-stone-200 p-4">
          <div className="grid gap-3 lg:grid-cols-[1fr_170px_150px_150px]">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search members..."
                className={`${inputClass} pl-11`}
              />
            </label>
            <select value={generationFilter} onChange={(event) => setGenerationFilter(event.target.value)} className={selectClass}>
              <option value="All">All generations</option>
              {generations.map((generation) => (
                <option key={generation} value={generation}>
                  Generation {generation}
                </option>
              ))}
            </select>
            <select value={genderFilter} onChange={(event) => setGenderFilter(event.target.value)} className={selectClass}>
              <option value="All">All genders</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className={selectClass}>
              <option value="All">All status</option>
              <option value="Alive">Alive</option>
              <option value="Deceased">Deceased</option>
            </select>
          </div>
          {selectedIds.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-stone-200 bg-[#fbf8f1] px-4 py-3">
              <p className="text-sm font-medium text-stone-700">{selectedIds.length} selected</p>
              <button
                type="button"
                onClick={handleBulkDelete}
                className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-700"
              >
                <Trash2 size={16} />
                Delete Selected
              </button>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <thead className="bg-[#fbf8f1] text-xs uppercase tracking-[0.16em] text-stone-500">
              <tr>
                <th className="w-12 px-4 py-4">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={(event) =>
                      setSelectedIds(event.target.checked ? filteredMembers.map((member) => member.id) : [])
                    }
                    aria-label="Select all visible members"
                  />
                </th>
                <th className="px-4 py-4">Name</th>
                <th className="px-4 py-4">Gender</th>
                <th className="px-4 py-4">Gen</th>
                <th className="px-4 py-4">Status</th>
                <th className="px-4 py-4">District</th>
                <th className="px-4 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 text-sm">
              {filteredMembers.map((member) => (
                <tr key={member.id} className={member.fatherId == null ? "bg-[#f1f8ea]" : "bg-white"}>
                  <td className="px-4 py-4">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(member.id)}
                      onChange={(event) =>
                        setSelectedIds((current) =>
                          event.target.checked ? [...current, member.id] : current.filter((id) => id !== member.id)
                        )
                      }
                      aria-label={`Select ${member.fullName}`}
                    />
                  </td>
                  <td className="px-4 py-4">
                    <div className="font-semibold text-stone-950">{member.fullName}</div>
                    <div className="mt-1 text-stone-500">{member.fatherId == null ? "Root Father" : member.profession || "No profession"}</div>
                  </td>
                  <td className="px-4 py-4">{member.gender}</td>
                  <td className="px-4 py-4">{member.generationLevel}</td>
                  <td className="px-4 py-4">
                    <span className="rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-semibold">
                      {member.isDeceased ? "Deceased" : "Alive"}
                    </span>
                  </td>
                  <td className="px-4 py-4">{member.address?.district || "-"}</td>
                  <td className="px-4 py-4">
                    <div className="flex justify-end gap-2">
                      <Link
                        to={`/admin/members/${member.id}/edit`}
                        className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-semibold text-stone-800"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDeleteMember(member.id)}
                        disabled={!canDeleteMember(member.id).canDelete}
                        title={canDeleteMember(member.id).reason}
                        className="rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-700 disabled:cursor-not-allowed disabled:border-stone-200 disabled:text-stone-400"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredMembers.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-stone-500">
                    No members match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-2 border-t border-stone-200 px-4 py-4 text-sm text-stone-600 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Showing {filteredMembers.length} of {members.length} members
          </p>
          <div className="flex items-center gap-2">
            <button type="button" className="rounded-lg border border-stone-200 px-3 py-2 text-stone-400" disabled>
              Previous
            </button>
            <span className="rounded-lg border border-[#cfddbc] bg-[#eef6e7] px-3 py-2 font-semibold text-[#35571e]">1</span>
            <button type="button" className="rounded-lg border border-stone-200 px-3 py-2 text-stone-400" disabled>
              Next
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

function MemberForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { members, saveMember } = useMembers();
  const editingMemberId = id ? Number(id) : null;
  const editingMember = editingMemberId ? members.find((member) => member.id === editingMemberId) : undefined;

  const [fullName, setFullName] = useState(editingMember?.fullName ?? "");
  const [gender, setGender] = useState<"Male" | "Female">(editingMember?.gender ?? "Male");
  const [dob, setDob] = useState(editingMember?.dob ?? "");
  const [photo, setPhoto] = useState(editingMember?.photo ?? "");
  const [profession, setProfession] = useState(editingMember?.profession ?? "");
  const [isDeceased, setIsDeceased] = useState(editingMember?.isDeceased ?? false);
  const [extraDetails, setExtraDetails] = useState(editingMember?.extraDetails ?? "");
  const [isRootFather, setIsRootFather] = useState(editingMember ? editingMember.fatherId == null : members.length === 0);
  const [fatherId, setFatherId] = useState<number | undefined>(editingMember?.fatherId);
  const [generationLevel, setGenerationLevel] = useState(editingMember?.generationLevel ?? 1);
  const [mobile, setMobile] = useState(editingMember?.mobile ?? "");
  const [email, setEmail] = useState(editingMember?.email ?? "");
  const [country, setCountry] = useState(editingMember?.address?.country || "Nepal");
  const [district, setDistrict] = useState(editingMember?.address?.district ?? "");
  const [municipality, setMunicipality] = useState(editingMember?.address?.municipality ?? "");
  const [ward, setWard] = useState(editingMember?.address?.ward?.toString() ?? "");
  const [tole, setTole] = useState(editingMember?.address?.tole ?? "");
  const [maritalStatus, setMaritalStatus] = useState<Person["maritalStatus"]>(editingMember?.maritalStatus ?? "Single");
  const [spouseName, setSpouseName] = useState(editingMember?.spouseName ?? "");

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const currentRootFather = members.find((member) => member.fatherId == null);
  const rootFatherExistsElsewhere = currentRootFather != null && currentRootFather.id !== editingMemberId;
  const selectedMunicipalities = country === "Nepal" ? nepalLocalLevels[district] ?? [] : [];
  const descendantIds = useMemo(() => {
    if (!editingMemberId) return new Set<number>();
    const ids = new Set<number>();
    const collect = (parentId: number) => {
      members
        .filter((member) => member.fatherId === parentId)
        .forEach((child) => {
          ids.add(child.id);
          collect(child.id);
        });
    };
    collect(editingMemberId);
    return ids;
  }, [editingMemberId, members]);
  const fatherOptions = members
    .filter((member) => member.gender === "Male" && member.id !== editingMemberId && !descendantIds.has(member.id))
    .map((member) => ({
      value: member.id,
      label: `${member.fullName} (Gen ${member.generationLevel})`,
    }));

  async function handlePhotoUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];

    const validationError = validateImageUpload(file);
    if (validationError) {
      alert(validationError);
      event.target.value = "";
      return;
    }

    setUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64Data = String(reader.result ?? "");
        const res = await uploadPhoto(file.name, base64Data);
        setPhoto(res.url);
      } catch (error) {
        alert(error instanceof Error ? error.message : "Failed to upload photo.");
      } finally {
        setUploading(false);
      }
    };
    reader.onerror = () => {
      alert("Failed to read file.");
      setUploading(false);
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    if (!fullName.trim()) {
      alert("Please enter a full name before saving the member.");
      return;
    }
    if (!isRootFather && members.length > 0 && !fatherId) {
      alert("Please select a father for this member.");
      return;
    }
    if (dob && new Date(dob) > new Date()) {
      alert("Date of birth cannot be in the future.");
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      alert("Please enter a valid email address.");
      return;
    }
    if (mobile.trim() && mobile.replace(/\D/g, "").length < 7) {
      alert("Please enter a valid mobile number.");
      return;
    }
    if (photo.trim() && !isValidUrl(photo.trim()) && !photo.trim().startsWith("/uploads/")) {
      alert("Please enter a valid photo URL.");
      return;
    }
    if (fatherId && descendantIds.has(fatherId)) {
      alert("A descendant cannot be selected as father.");
      return;
    }

    const nextId = editingMemberId ?? (members.length === 0 ? 1 : Math.max(...members.map((member) => member.id)) + 1);
    const wardValue = ward.trim() === "" ? undefined : isNaN(Number(ward)) ? ward.trim() : Number(ward);
    const memberData: Person = {
      id: nextId,
      fullName: fullName.trim(),
      profession: profession.trim() || undefined,
      gender,
      maritalStatus,
      spouseName: spouseName.trim() || undefined,
      mobile: mobile.trim() || undefined,
      email: email.trim() || undefined,
      extraDetails: extraDetails.trim() || undefined,
      photo: photo.trim() || undefined,
      generationLevel: isRootFather ? 1 : members.length === 0 ? 1 : generationLevel,
      fatherId: isRootFather ? undefined : fatherId,
      address: {
        country: country.trim(),
        district: district.trim(),
        municipality: municipality.trim(),
        tole: tole.trim() || undefined,
        ward: wardValue,
      },
      dob,
      isDeceased,
    };

    setSaving(true);
    try {
      await saveMember(memberData);
      navigate("/admin/members");
    } catch (error) {
      alert(error instanceof Error ? `Failed to save member: ${error.message}` : "Failed to save member.");
    } finally {
      setSaving(false);
    }
  }

  if (editingMemberId && !editingMember) {
    return <Navigate to="/admin/members" replace />;
  }

  return (
    <>
      <PageTitle eyebrow={editingMemberId ? "Edit Record" : "New Record"} title={editingMemberId ? "Edit Member" : "Add Member"}>
        <Link to="/admin/members" className="rounded-lg border border-stone-300 bg-white px-4 py-3 text-sm font-semibold text-stone-800">
          Back to Members
        </Link>
      </PageTitle>

      <form onSubmit={handleSubmit} className="grid gap-5">
        <details open className={`${cardClass} overflow-hidden`}>
          <summary className="cursor-pointer border-b border-stone-200 bg-[linear-gradient(90deg,#edf6e7,#fbf8f1,#edf2f8)] p-5 font-serif text-2xl font-semibold">
            Personal Information
          </summary>
          <div className="p-5">
            <div className="grid gap-6 lg:grid-cols-[200px_1fr]">
              {/* Left Column: Photo Preview & Controls */}
              <div className="flex flex-col">
                <span className="mb-2 block text-sm font-semibold text-stone-700">Portrait Photo</span>

                {/* Preview / dropzone */}
                <label
                  htmlFor="photo-upload-input"
                  className={`group relative block aspect-square w-full max-w-[200px] overflow-hidden rounded-xl border-2 border-dashed border-stone-300 bg-[linear-gradient(135deg,#eaf4df,#f8efe1)] transition ${
                    uploading || saving
                      ? "cursor-not-allowed opacity-70"
                      : "cursor-pointer hover:border-[#4B7A27] hover:shadow-sm"
                  }`}
                >
                  {photo ? (
                    <>
                      <img src={resolvePhotoUrl(photo)} alt={fullName || "Member preview"} className="h-full w-full object-cover" />
                      <span className="absolute inset-0 hidden items-center justify-center bg-stone-950/45 text-sm font-semibold text-white group-hover:flex">
                        <Upload size={16} className="mr-1.5" />
                        Change
                      </span>
                    </>
                  ) : (
                    <span className="flex h-full w-full flex-col items-center justify-center gap-2 px-3 text-center text-[#4B7A27]">
                      <Upload size={26} />
                      <span className="text-xs font-medium leading-tight text-stone-500">
                        {uploading ? "Uploading..." : "Click to upload a photo"}
                      </span>
                    </span>
                  )}
                  {uploading && (
                    <span className="absolute inset-0 flex items-center justify-center bg-white/70 text-sm font-semibold text-[#4B7A27]">
                      Uploading...
                    </span>
                  )}
                </label>

                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                  id="photo-upload-input"
                  disabled={uploading || saving}
                />

                <div className="mt-2 flex items-center justify-between gap-2">
                  <p className="text-[11px] leading-tight text-stone-400">JPG or PNG, up to 10MB.</p>
                  {photo && (
                    <button
                      type="button"
                      onClick={() => setPhoto("")}
                      disabled={uploading || saving}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500 transition hover:text-red-700 disabled:opacity-50"
                    >
                      <Trash2 size={13} />
                      Remove
                    </button>
                  )}
                </div>
              </div>

              {/* Right Column: Name, Gender, DOB */}
              <div className="grid gap-4 content-start">
                <Field label="Name" required>
                  <input value={fullName} onChange={(event) => setFullName(event.target.value)} className={inputClass} required disabled={saving || uploading} />
                </Field>
                
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Gender">
                    <select value={gender} onChange={(event) => setGender(event.target.value as "Male" | "Female")} className={selectClass} disabled={saving || uploading}>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </Field>
                  <Field label="DOB">
                    <input type="date" value={dob} onChange={(event) => setDob(event.target.value)} className={inputClass} disabled={saving || uploading} />
                  </Field>
                </div>
              </div>
            </div>
          </div>
        </details>

        <details open className={`${cardClass} p-5`}>
          <summary className="cursor-pointer font-serif text-2xl font-semibold">Family Information</summary>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2 rounded-lg border border-[#cfddbc] bg-[#f1f8ea] p-4">
              <label className="flex items-center justify-between gap-4">
                <span>
                  <span className="block text-sm font-semibold text-stone-900">Root Father</span>
                  <span className="block text-sm text-stone-600">Create the top ancestor with no father.</span>
                </span>
                <input
                  type="checkbox"
                  checked={isRootFather}
                  disabled={rootFatherExistsElsewhere || saving || uploading}
                  onChange={(event) => {
                    setIsRootFather(event.target.checked);
                    if (event.target.checked) {
                      setFatherId(undefined);
                      setGenerationLevel(1);
                    }
                  }}
                />
              </label>
              {rootFatherExistsElsewhere && <p className="mt-2 text-sm text-red-700">Another root father already exists.</p>}
            </div>
            <Field label="Father" required={!isRootFather}>
              <Select
                options={fatherOptions}
                isClearable
                isDisabled={isRootFather || saving || uploading}
                value={fatherOptions.find((option) => option.value === fatherId) ?? null}
                styles={selectStyles}
                placeholder="Search father..."
                onChange={(selected) => {
                  const selectedFatherId = selected?.value;
                  setFatherId(selectedFatherId);
                  const selectedFather = members.find((member) => member.id === selectedFatherId);
                  setGenerationLevel(selectedFather ? selectedFather.generationLevel + 1 : 1);
                }}
              />
            </Field>
            <Field label="Generation">
              <input value={generationLevel} className={`${inputClass} bg-stone-100`} readOnly />
            </Field>
          </div>
        </details>

        <details open className={`${cardClass} p-5`}>
          <summary className="cursor-pointer font-serif text-2xl font-semibold">Contact Information</summary>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <Field label="Mobile">
              <input value={mobile} onChange={(event) => setMobile(event.target.value)} className={inputClass} disabled={saving || uploading} />
            </Field>
            <Field label="Email">
              <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} disabled={saving || uploading} />
            </Field>
          </div>
        </details>

        <details open className={`${cardClass} p-5`}>
          <summary className="cursor-pointer font-serif text-2xl font-semibold">Address Information</summary>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <Field label="Country">
              <select
                value={country}
                disabled={saving || uploading}
                onChange={(event) => {
                  setCountry(event.target.value);
                  setDistrict("");
                  setMunicipality("");
                }}
                className={selectClass}
              >
                {countries.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="District">
              {country === "Nepal" ? (
                <select value={district} onChange={(event) => setDistrict(event.target.value)} className={selectClass} disabled={saving || uploading}>
                  <option value="">Select district</option>
                  {nepalDistricts.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              ) : (
                <input value={district} onChange={(event) => setDistrict(event.target.value)} className={inputClass} disabled={saving || uploading} />
              )}
            </Field>
            <Field label="Municipality">
              {country === "Nepal" && selectedMunicipalities.length > 0 ? (
                <select value={municipality} onChange={(event) => setMunicipality(event.target.value)} className={selectClass} disabled={saving || uploading}>
                  <option value="">Select municipality</option>
                  {selectedMunicipalities.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              ) : (
                <input value={municipality} onChange={(event) => setMunicipality(event.target.value)} className={inputClass} disabled={saving || uploading} />
              )}
            </Field>
            <Field label="Ward">
              <input value={ward} onChange={(event) => setWard(event.target.value)} className={inputClass} disabled={saving || uploading} />
            </Field>
            <Field label="Tole">
              <input value={tole} onChange={(event) => setTole(event.target.value)} className={inputClass} disabled={saving || uploading} />
            </Field>
          </div>
        </details>

        <details open className={`${cardClass} p-5`}>
          <summary className="cursor-pointer font-serif text-2xl font-semibold">Additional Information</summary>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <Field label="Profession">
              <input value={profession} onChange={(event) => setProfession(event.target.value)} className={inputClass} disabled={saving || uploading} />
            </Field>
            <Field label="Status">
              <select value={isDeceased ? "Deceased" : "Alive"} onChange={(event) => setIsDeceased(event.target.value === "Deceased")} className={selectClass} disabled={saving || uploading}>
                <option value="Alive">Alive</option>
                <option value="Deceased">Deceased</option>
              </select>
            </Field>
            <Field label="Marital Status">
              <select value={maritalStatus} onChange={(event) => setMaritalStatus(event.target.value as Person["maritalStatus"])} className={selectClass} disabled={saving || uploading}>
                <option value="Single">Single</option>
                <option value="Married">Married</option>
                <option value="Divorced">Divorced</option>
                <option value="Widowed">Widowed</option>
              </select>
            </Field>
            <Field label="Spouse Name">
              <input value={spouseName} onChange={(event) => setSpouseName(event.target.value)} className={inputClass} disabled={saving || uploading} />
            </Field>
            <Field label="Notes" className="md:col-span-2">
              <textarea value={extraDetails} onChange={(event) => setExtraDetails(event.target.value)} className={inputClass} rows={4} disabled={saving || uploading} />
            </Field>
          </div>
        </details>

        <div className="flex flex-wrap justify-end gap-3">
          <Link to="/admin/members" className={`rounded-lg border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-800 ${saving || uploading ? "pointer-events-none opacity-50" : ""}`}>
            Cancel
          </Link>
          <button type="submit" disabled={saving || uploading} className="rounded-lg bg-[#4B7A27] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">
            {saving ? "Saving..." : (editingMemberId ? "Update Member" : "Add Member")}
          </button>
        </div>
      </form>
    </>
  );
}

function Field({
  label,
  required,
  className = "",
  children,
}: {
  label: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-sm font-semibold text-stone-700">
        {label}
        {required && <span className="ml-1 text-red-700">*</span>}
      </span>
      {children}
    </label>
  );
}

function ImportMembers() {
  const { members, setMembers } = useMembers();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [importRows, setImportRows] = useState<ImportRow[]>([]);
  const [importErrors, setImportErrors] = useState<Record<number, string[]>>({});
  const [importSummary, setImportSummary] = useState<{ imported: number; skipped: number; failed: number } | null>(null);

  function handleFileInput(files: FileList | null) {
    if (!files || files.length === 0) return;
    const file = files[0];
    const reader = new FileReader();
    reader.onload = () => {
      const rows = parseCSV(String(reader.result ?? ""));
      setImportRows(rows);
      setImportErrors(validateImportRows(rows, members));
      setImportSummary(null);
      setUploadedFileName(file.name);
    };
    reader.readAsText(file);
  }

  function handleImportConfirm() {
    const errors = validateImportRows(importRows, members);
    setImportErrors(errors);
    if (Object.keys(errors).length > 0) return;

    let nextId = Math.max(0, ...members.map((member) => member.id)) + 1;
    const nameToId = new Map<string, number>();
    members.forEach((member) => nameToId.set(member.fullName.trim().toLowerCase(), member.id));

    const newMembers: Person[] = [];
    for (const row of importRows) {
      const nameKey = row.fullName.trim().toLowerCase();
      if (nameToId.has(nameKey)) continue;
      const assignedId = nextId++;
      nameToId.set(nameKey, assignedId);
      const fatherName = (row.fatherName || "").trim();
      const fatherId = fatherName ? nameToId.get(fatherName.toLowerCase()) : undefined;
      const wardValue = row.ward?.trim() === "" ? undefined : isNaN(Number(row.ward)) ? row.ward : Number(row.ward);
      const father = members.find((member) => member.id === fatherId) ?? newMembers.find((member) => member.id === fatherId);

      newMembers.push({
        id: assignedId,
        fullName: row.fullName.trim(),
        profession: row.profession?.trim() || undefined,
        gender: row.gender?.trim() === "Female" ? "Female" : "Male",
        maritalStatus: undefined,
        generationLevel: father ? father.generationLevel + 1 : 1,
        fatherId,
        address: {
          country: "Nepal",
          district: row.district?.trim() || "",
          municipality: row.municipality?.trim() || "",
          ward: wardValue,
        },
        dob: row.dob?.trim() || "",
        isDeceased: row.status?.trim().toLowerCase() === "deceased",
      });
    }

    setMembers((current) => [...current, ...newMembers]);
    setImportSummary({ imported: newMembers.length, skipped: importRows.length - newMembers.length, failed: 0 });
    setImportRows([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <>
      <PageTitle eyebrow="CSV" title="Import Members">
        <button
          type="button"
          onClick={downloadTemplate}
          className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-3 text-sm font-semibold text-stone-800"
        >
          <Download size={17} />
          Template
        </button>
      </PageTitle>
      <div className={`${cardClass} p-5`}>
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#4B7A27] px-4 py-3 text-sm font-semibold text-white">
            <Upload size={17} />
            Upload CSV
            <input ref={fileInputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(event) => handleFileInput(event.target.files)} />
          </label>
          {uploadedFileName && <span className="rounded-full border border-stone-200 bg-[#fbf8f1] px-3 py-2 text-sm text-stone-700">{uploadedFileName}</span>}
          <button
            type="button"
            onClick={() => {
              setImportRows([]);
              setImportErrors({});
              setUploadedFileName(null);
              setImportSummary(null);
              if (fileInputRef.current) fileInputRef.current.value = "";
            }}
            className="rounded-lg border border-stone-300 bg-white px-4 py-3 text-sm font-semibold text-stone-800"
          >
            Clear
          </button>
        </div>

        {importRows.length > 0 && (
          <>
            <div className="mt-5 text-sm text-stone-600">
              Rows: {importRows.length} | Valid: {importRows.filter((_, index) => !importErrors[index]).length} | Invalid: {Object.keys(importErrors).length}
            </div>
            <div className="mt-4 overflow-x-auto rounded-lg border border-stone-200">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-[#fbf8f1] text-xs uppercase tracking-[0.16em] text-stone-500">
                  <tr>
                    <th className="px-3 py-3">#</th>
                    <th className="px-3 py-3">Full Name</th>
                    <th className="px-3 py-3">Gender</th>
                    <th className="px-3 py-3">Father Name</th>
                    <th className="px-3 py-3">District</th>
                    <th className="px-3 py-3">Municipality</th>
                    <th className="px-3 py-3">Ward</th>
                    <th className="px-3 py-3">DOB</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Errors</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {importRows.map((row, index) => (
                    <tr key={`${row.__line}-${index}`} className={importErrors[index] ? "bg-red-50" : "bg-white"}>
                      <td className="px-3 py-3">{row.__line ?? index + 1}</td>
                      <td className="px-3 py-3">{row.fullName}</td>
                      <td className="px-3 py-3">{row.gender}</td>
                      <td className="px-3 py-3">{row.fatherName}</td>
                      <td className="px-3 py-3">{row.district}</td>
                      <td className="px-3 py-3">{row.municipality}</td>
                      <td className="px-3 py-3">{row.ward}</td>
                      <td className="px-3 py-3">{row.dob}</td>
                      <td className="px-3 py-3">{row.status}</td>
                      <td className="px-3 py-3 text-red-700">{(importErrors[index] || []).join(" ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button
              type="button"
              onClick={handleImportConfirm}
              disabled={Object.keys(importErrors).length > 0}
              className="mt-5 rounded-lg bg-[#4B7A27] px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-stone-300"
            >
              Import Valid Rows
            </button>
          </>
        )}
        {importSummary && (
          <p className="mt-5 rounded-lg border border-[#cfddbc] bg-[#f1f8ea] px-4 py-3 text-sm text-[#35571e]">
            Imported: {importSummary.imported} | Skipped: {importSummary.skipped} | Failed: {importSummary.failed}
          </p>
        )}
      </div>
    </>
  );
}

function ExportData() {
  const { members } = useMembers();
  return (
    <>
      <PageTitle eyebrow="Archives" title="Export Data" />
      <div className={`${cardClass} p-6`}>
        <p className="font-serif text-2xl font-semibold">Members CSV</p>
        <button
          type="button"
          onClick={() => exportMembers(members, members)}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#4B7A27] px-5 py-3 text-sm font-semibold text-white"
        >
          <Download size={17} />
          Export Members
        </button>
      </div>
    </>
  );
}

function Branches() {
  const { members } = useMembers();
  const branches = useMemo(
    () => members.filter((member) => members.some((child) => child.fatherId === member.id)),
    [members]
  );
  return (
    <>
      <PageTitle eyebrow="Lineage" title="Branches" />
      <div className={`${cardClass} divide-y divide-stone-200`}>
        {branches.map((member) => (
          <div key={member.id} className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-serif text-xl font-semibold">{member.fullName}</p>
              <p className="text-sm text-stone-500">Generation {member.generationLevel}</p>
            </div>
            <p className="text-sm font-medium text-stone-700">{members.filter((child) => child.fatherId === member.id).length} direct children</p>
          </div>
        ))}
      </div>
    </>
  );
}

function AdminOnly({ children }: { children: React.ReactNode }) {
  const { isAdmin, isAuthReady } = useAuth();
  if (!isAuthReady) return null;
  if (!isAdmin) return <Navigate to="/admin/members" replace />;
  return <>{children}</>;
}

function UsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [form, setForm] = useState({ username: "", email: "", password: "", role: "editor" as "admin" | "editor" });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchUsers()
      .then((list) => {
        if (!cancelled) {
          setUsers(list);
          setLoadError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : "Failed to load users.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const reload = () => setRefreshKey((key) => key + 1);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (!form.username.trim()) {
      alert("Username is required.");
      return;
    }
    if (form.password.length < 8) {
      alert("Password must be at least 8 characters.");
      return;
    }
    setCreating(true);
    try {
      await createUser({
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      });
      setForm({ username: "", email: "", password: "", role: "editor" });
      reload();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to create user.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <>
      <PageTitle eyebrow="Access" title="Users & Access" />

      <div className={`${cardClass} p-5`}>
        <div className="flex items-center gap-2">
          <UserPlus size={18} className="text-[#4B7A27]" />
          <p className="font-serif text-xl font-semibold">Add a user</p>
        </div>
        <form onSubmit={handleCreate} className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Field label="Username" required>
            <input value={form.username} onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))} className={inputClass} disabled={creating} />
          </Field>
          <Field label="Email">
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className={inputClass}
              disabled={creating}
              placeholder="for password resets"
            />
          </Field>
          <Field label="Password" required>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              className={inputClass}
              disabled={creating}
              placeholder="min 8 characters"
            />
          </Field>
          <Field label="Role">
            <select value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as "admin" | "editor" }))} className={selectClass} disabled={creating}>
              <option value="editor">Editor</option>
              <option value="admin">Admin</option>
            </select>
          </Field>
          <div className="md:col-span-2 lg:col-span-4">
            <button type="submit" disabled={creating} className="rounded-lg bg-[#4B7A27] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">
              {creating ? "Creating..." : "Create user"}
            </button>
          </div>
        </form>
        <p className="mt-3 text-xs text-stone-500">Editors can manage members. Admins can also manage users, branches, and settings.</p>
      </div>

      <div className={`${cardClass} mt-5 overflow-hidden`}>
        <div className="border-b border-stone-200 px-5 py-4">
          <p className="font-serif text-xl font-semibold">All users</p>
        </div>
        {loading ? (
          <p className="px-5 py-8 text-center text-sm text-stone-500">Loading users...</p>
        ) : loadError ? (
          <p className="px-5 py-8 text-center text-sm text-red-700">{loadError}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead className="bg-[#fbf8f1] text-xs uppercase tracking-[0.16em] text-stone-500">
                <tr>
                  <th className="px-5 py-4">User</th>
                  <th className="px-5 py-4">Role</th>
                  <th className="px-5 py-4">Added</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 text-sm">
                {users.map((item) => (
                  <UserRow key={item.id} user={item} isSelf={currentUser?.id === item.id} onChanged={reload} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

function UserRow({ user, isSelf, onChanged }: { user: AuthUser; isSelf: boolean; onChanged: () => void }) {
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [pw, setPw] = useState("");

  async function changeRole(role: "admin" | "editor") {
    setBusy(true);
    try {
      await updateUser(user.id, { role });
      onChanged();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to update role.");
      setBusy(false);
    }
  }

  async function savePassword() {
    if (pw.length < 8) {
      alert("Password must be at least 8 characters.");
      return;
    }
    setBusy(true);
    try {
      await updateUser(user.id, { password: pw });
      setPw("");
      setShowPw(false);
      alert(`Password updated for ${user.username}.`);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to update password.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Delete ${user.username}? This cannot be undone.`)) return;
    setBusy(true);
    try {
      await deleteUser(user.id);
      onChanged();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete user.");
      setBusy(false);
    }
  }

  const isLockedMaster = !!user.isMaster && !isSelf;
  const masterTitle = isLockedMaster ? "Protected master account — only its owner can manage it" : undefined;

  return (
    <tr className="bg-white align-top">
      <td className="px-5 py-4">
        <div className="flex items-center gap-2 font-semibold text-stone-950">
          {user.username}
          {isSelf && <span className="text-xs font-normal text-stone-400">(you)</span>}
          {user.isMaster && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#35571e]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#35571e]">
              <Crown size={11} />
              Master
            </span>
          )}
        </div>
        <div className="mt-1 text-stone-500">{user.email || "No email"}</div>
      </td>
      <td className="px-5 py-4">
        <select
          value={user.role}
          disabled={busy || isSelf || isLockedMaster}
          onChange={(e) => changeRole(e.target.value as "admin" | "editor")}
          className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm disabled:opacity-60"
          title={isSelf ? "You cannot change your own role" : masterTitle}
        >
          <option value="editor">Editor</option>
          <option value="admin">Admin</option>
        </select>
      </td>
      <td className="px-5 py-4 text-stone-600">{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"}</td>
      <td className="px-5 py-4">
        <div className="flex flex-col items-end gap-2">
          <div className="flex gap-2">
            <button type="button" onClick={() => setShowPw((v) => !v)} disabled={busy || isLockedMaster} title={masterTitle} className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-semibold text-stone-800 disabled:opacity-50">
              Change password
            </button>
            <button
              type="button"
              onClick={remove}
              disabled={busy || isSelf || isLockedMaster}
              title={isSelf ? "You cannot delete your own account" : masterTitle}
              className="rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-700 disabled:cursor-not-allowed disabled:border-stone-200 disabled:text-stone-400"
            >
              Delete
            </button>
          </div>
          {showPw && !isLockedMaster && (
            <div className="flex gap-2">
              <input
                type="password"
                value={pw}
                onChange={(e) => setPw(e.target.value)}
                placeholder="New password"
                className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
              <button type="button" onClick={savePassword} disabled={busy} className="rounded-lg bg-[#4B7A27] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
                Save
              </button>
            </div>
          )}
        </div>
      </td>
    </tr>
  );
}

function ChangePasswordCard() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!current) {
      alert("Please enter your current password.");
      return;
    }
    if (next.length < 8) {
      alert("New password must be at least 8 characters.");
      return;
    }
    if (next !== confirm) {
      alert("New passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await changePassword(current, next);
      setCurrent("");
      setNext("");
      setConfirm("");
      alert("Password updated.");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to update password.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`${cardClass} mt-5 p-6`}>
      <div className="flex items-center gap-2">
        <KeyRound size={18} className="text-[#4B7A27]" />
        <p className="font-serif text-2xl font-semibold">Change your password</p>
      </div>
      <form onSubmit={submit} className="mt-4 grid gap-4 md:grid-cols-3">
        <Field label="Current password" required>
          <input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} className={inputClass} disabled={busy} autoComplete="current-password" />
        </Field>
        <Field label="New password" required>
          <input type="password" value={next} onChange={(e) => setNext(e.target.value)} className={inputClass} disabled={busy} autoComplete="new-password" />
        </Field>
        <Field label="Confirm new" required>
          <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputClass} disabled={busy} autoComplete="new-password" />
        </Field>
        <div className="flex flex-wrap items-center gap-4 md:col-span-3">
          <button type="submit" disabled={busy} className="rounded-lg bg-[#4B7A27] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">
            {busy ? "Updating..." : "Update password"}
          </button>
          <Link to="/admin/forgot-password" className="text-sm font-semibold text-[#35571e] hover:underline">
            Forgot your current password?
          </Link>
        </div>
      </form>
    </div>
  );
}

function AssetUploader({
  label,
  value,
  busy,
  onUpload,
  onClear,
  inputId,
}: {
  label: string;
  value: string;
  busy: boolean;
  onUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onClear: () => void;
  inputId: string;
}) {
  return (
    <div>
      <span className="mb-2 block text-sm font-semibold text-stone-700">{label}</span>
      <div className="flex items-center gap-4">
        <label
          htmlFor={inputId}
          className={`flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-stone-300 bg-[linear-gradient(135deg,#eaf4df,#f8efe1)] text-[#4B7A27] transition ${
            busy ? "cursor-not-allowed opacity-70" : "cursor-pointer hover:border-[#4B7A27]"
          }`}
        >
          {value ? (
            <img src={resolvePhotoUrl(value)} alt={label} className="h-full w-full object-contain" />
          ) : (
            <Upload size={20} />
          )}
        </label>
        <div className="min-w-0">
          <p className="text-xs text-stone-500">{busy ? "Uploading..." : "PNG or JPG, square works best."}</p>
          {value && (
            <button type="button" onClick={onClear} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-stone-500 hover:text-red-700">
              <Trash2 size={13} />
              Remove
            </button>
          )}
        </div>
        <input id={inputId} type="file" accept="image/*" onChange={onUpload} className="hidden" disabled={busy} />
      </div>
    </div>
  );
}

type StoredFamilyExtras = {
  logo?: string;
  favicon?: string;
  contactEmail?: string;
  contactPhone?: string;
  contributors?: Contributor[];
  showDob?: boolean;
  showAddress?: boolean;
  showContact?: boolean;
};

// Self-contained editor for the Home page hero carousel. Fetches the live family
// and saves via the /family merge, so it never clobbers other settings.
function HeroSlidesCard() {
  const [family, setFamily] = useState<Family | null>(null);
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploadingId, setUploadingId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchFamily()
      .then((f) => {
        if (cancelled) return;
        setFamily(f);
        setSlides(f.heroSlides ?? []);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  function addSlide() {
    setSlides((list) => [
      ...list,
      { id: (list.reduce((max, s) => Math.max(max, s.id), 0) || 0) + 1, photoUrl: "", title: "", caption: "" },
    ]);
  }
  function updateSlide(id: number, patch: Partial<HeroSlide>) {
    setSlides((list) => list.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }
  function removeSlide(id: number) {
    setSlides((list) => list.filter((s) => s.id !== id));
  }
  async function uploadSlidePhoto(event: React.ChangeEvent<HTMLInputElement>, id: number) {
    const file = event.target.files?.[0];
    if (!file) return;
    const validationError = validateImageUpload(file);
    if (validationError) {
      alert(validationError);
      event.target.value = "";
      return;
    }
    setUploadingId(id);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await uploadPhoto(file.name, String(reader.result ?? ""));
        updateSlide(id, { photoUrl: res.url });
      } catch (error) {
        alert(error instanceof Error ? error.message : "Failed to upload image.");
      } finally {
        setUploadingId(null);
      }
    };
    reader.onerror = () => {
      alert("Failed to read file.");
      setUploadingId(null);
    };
    reader.readAsDataURL(file);
  }
  async function save() {
    if (!family) return;
    setSaving(true);
    try {
      const cleaned = slides
        .filter((s) => s.photoUrl.trim())
        .map((s) => ({ id: s.id, photoUrl: s.photoUrl.trim(), title: (s.title || "").trim(), caption: (s.caption || "").trim() }));
      const saved = await saveFamily({ ...family, heroSlides: cleaned });
      setFamily(saved);
      setSlides(saved.heroSlides ?? cleaned);
      alert("Hero carousel saved.");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to save carousel.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SettingsCard
      title="Home Hero Carousel"
      description="Photo slides that rotate in the Home page banner, alongside the founder card. Each needs a photo; title and caption are optional."
    >
      <div className="grid gap-4">
        {slides.length === 0 && (
          <p className="rounded-lg border border-dashed border-stone-300 bg-[#fbf8f1] px-4 py-6 text-center text-sm text-stone-500">
            No slides yet. The founder card always shows; add photos here to make the banner rotate.
          </p>
        )}
        {slides.map((s) => (
          <div key={s.id} className="rounded-lg border border-stone-200 bg-[#fbf8f1] p-4">
            <div className="flex items-start gap-4">
              <div className="shrink-0">
                {resolvePhotoUrl(s.photoUrl) ? (
                  <img src={resolvePhotoUrl(s.photoUrl)} alt={s.title || "Slide"} className="h-20 w-16 rounded-md border border-stone-200 object-cover" />
                ) : (
                  <div className="flex h-20 w-16 items-center justify-center rounded-md border border-dashed border-stone-300 bg-white text-[10px] text-stone-400">
                    No photo
                  </div>
                )}
                <label className="mt-2 block cursor-pointer text-center text-[11px] font-semibold text-[#4B7A27] hover:underline">
                  {uploadingId === s.id ? "Uploading…" : "Upload"}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadSlidePhoto(e, s.id)} disabled={uploadingId === s.id} />
                </label>
              </div>
              <div className="grid flex-1 gap-3">
                <Field label="Title">
                  <input value={s.title ?? ""} onChange={(e) => updateSlide(s.id, { title: e.target.value })} placeholder="e.g. Annual gathering, 2081" className={inputClass} />
                </Field>
                <Field label="Caption">
                  <input value={s.caption ?? ""} onChange={(e) => updateSlide(s.id, { caption: e.target.value })} className={inputClass} />
                </Field>
              </div>
              <button
                type="button"
                onClick={() => removeSlide(s.id)}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-500 transition hover:border-red-200 hover:text-red-600"
              >
                <Trash2 size={13} />
                Remove
              </button>
            </div>
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={addSlide}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#b9cda2] px-4 py-2.5 text-sm font-semibold text-[#35571e] transition hover:bg-[#eef6e7]"
          >
            <Plus size={15} />
            Add slide
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving || !family}
            className="rounded-lg bg-[#4B7A27] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save carousel"}
          </button>
        </div>
      </div>
    </SettingsCard>
  );
}

function SettingsCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`${cardClass} mt-5 p-6 first:mt-0`}>
      <p className="font-serif text-2xl font-semibold text-stone-950">{title}</p>
      {description && <p className="mt-1 text-sm text-stone-500">{description}</p>}
      <div className="mt-5">{children}</div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Audit Logs                                                                 */
/* -------------------------------------------------------------------------- */

const AUDIT_ACTION_META: Record<string, { label: string; tone: string }> = {
  "auth.login": { label: "Sign in", tone: "bg-[#35571e]/10 text-[#35571e]" },
  "auth.logout": { label: "Sign out", tone: "bg-stone-200 text-stone-700" },
  "auth.login_failed": { label: "Failed sign-in", tone: "bg-red-100 text-red-700" },
  "auth.password_change": { label: "Password change", tone: "bg-amber-100 text-amber-800" },
  "member.create": { label: "Member added", tone: "bg-[#35571e]/10 text-[#35571e]" },
  "member.update": { label: "Member edited", tone: "bg-amber-100 text-amber-800" },
  "member.bulk_save": { label: "Members bulk update", tone: "bg-sky-100 text-sky-800" },
  "member.delete": { label: "Member deleted", tone: "bg-red-100 text-red-700" },
  "user.create": { label: "User created", tone: "bg-[#35571e]/10 text-[#35571e]" },
  "user.update": { label: "User updated", tone: "bg-amber-100 text-amber-800" },
  "user.role_change": { label: "Privilege change", tone: "bg-purple-100 text-purple-800" },
  "user.delete": { label: "User deleted", tone: "bg-red-100 text-red-700" },
  "settings.update": { label: "Settings updated", tone: "bg-sky-100 text-sky-800" },
  "news.update": { label: "News updated", tone: "bg-sky-100 text-sky-800" },
  "backup.download": { label: "Backup downloaded", tone: "bg-stone-200 text-stone-700" },
  restore: { label: "Backup restored", tone: "bg-red-100 text-red-700" },
  "audit.clear": { label: "Logs cleared", tone: "bg-red-100 text-red-700" },
};

function AuditLogsPage() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchAuditLog(500)
      .then((data) => {
        if (!cancelled) {
          setEntries(data ?? []);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load audit log.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  async function handleClear() {
    if (!window.confirm("Clear the entire audit log? This cannot be undone.")) return;
    try {
      await clearAuditLog();
      setRefreshKey((k) => k + 1);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to clear log.");
    }
  }

  return (
    <>
      <PageTitle eyebrow="System" title="Audit Logs">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setRefreshKey((k) => k + 1)}
            className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-800"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={entries.length === 0}
            className="rounded-lg border border-red-300 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 disabled:opacity-50"
          >
            Clear log
          </button>
        </div>
      </PageTitle>

      <p className="-mt-2 mb-5 max-w-2xl text-sm text-stone-500">
        A running record of sign-ins and changes to members, users, settings, and backups.
      </p>

      <div className={`${cardClass} overflow-hidden`}>
        {loading ? (
          <p className="px-5 py-8 text-center text-sm text-stone-500">Loading audit log…</p>
        ) : error ? (
          <p className="px-5 py-8 text-center text-sm text-red-700">{error}</p>
        ) : entries.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-stone-500">No activity recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead className="bg-[#fbf8f1] text-xs uppercase tracking-[0.16em] text-stone-500">
                <tr>
                  <th className="px-5 py-4">When</th>
                  <th className="px-5 py-4">Action</th>
                  <th className="px-5 py-4">Details</th>
                  <th className="px-5 py-4">By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 text-sm">
                {entries.map((entry) => {
                  const meta = AUDIT_ACTION_META[entry.action] || { label: entry.action, tone: "bg-stone-200 text-stone-700" };
                  return (
                    <tr key={entry.id} className="bg-white align-top">
                      <td className="whitespace-nowrap px-5 py-4 text-stone-600">{new Date(entry.at).toLocaleString()}</td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${meta.tone}`}>{meta.label}</span>
                      </td>
                      <td className="px-5 py-4 text-stone-700">{entry.detail}</td>
                      <td className="whitespace-nowrap px-5 py-4">
                        <span className="font-medium text-stone-900">{entry.actorUsername}</span>
                        {entry.ip && <span className="block text-xs text-stone-400">{entry.ip}</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Backup & Restore                                                           */
/* -------------------------------------------------------------------------- */

function BackupsPage() {
  const [downloading, setDownloading] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleBackup() {
    setDownloading(true);
    setError(null);
    setMessage(null);
    try {
      await downloadBackup();
      setMessage("Backup downloaded. Keep the .zip file somewhere safe.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Backup failed.");
    } finally {
      setDownloading(false);
    }
  }

  async function handleRestore() {
    if (!restoreFile) return;
    if (
      !window.confirm(
        "Restoring will OVERWRITE all current members, family settings, users, news, and photos with the contents of this backup. This cannot be undone. Continue?"
      )
    )
      return;
    setRestoring(true);
    setError(null);
    setMessage(null);
    try {
      const result = await restoreBackup(restoreFile);
      const { members, users, photos } = result.counts;
      setMessage(`${result.message} Restored ${members ?? 0} members, ${users ?? 0} users, ${photos} photos. Reloading…`);
      setTimeout(() => window.location.reload(), 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Restore failed.");
    } finally {
      setRestoring(false);
    }
  }

  return (
    <>
      <PageTitle eyebrow="System" title="Backup & Restore" />
      <p className="-mt-2 mb-5 max-w-2xl text-sm text-stone-500">
        Download a complete snapshot of your archive — every member, the family settings, team accounts,
        contributors, news, and all uploaded photos — as a single .zip file. Restore re-imports that file.
      </p>

      <div className={`${cardClass} p-6`}>
        <div className="flex items-center gap-2">
          <Download size={18} className="text-[#4B7A27]" />
          <p className="font-serif text-xl font-semibold">Create a backup</p>
        </div>
        <p className="mt-1 text-sm text-stone-500">
          Includes all data and photos, plus a <span className="font-medium">members.csv</span> you can open in Excel.
        </p>
        <button
          type="button"
          onClick={handleBackup}
          disabled={downloading}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#4B7A27] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          <Download size={16} />
          {downloading ? "Preparing…" : "Download backup (.zip)"}
        </button>
      </div>

      <div className={`${cardClass} mt-5 p-6`}>
        <div className="flex items-center gap-2">
          <Upload size={18} className="text-[#4B7A27]" />
          <p className="font-serif text-xl font-semibold">Restore from a backup</p>
        </div>
        <p className="mt-1 text-sm text-stone-500">
          Upload a .zip created here. This <span className="font-semibold text-red-700">replaces all current data and photos</span>.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <input
            type="file"
            accept=".zip,application/zip"
            onChange={(e) => {
              setRestoreFile(e.target.files?.[0] ?? null);
              setMessage(null);
              setError(null);
            }}
            className="text-sm"
          />
          <button
            type="button"
            onClick={handleRestore}
            disabled={!restoreFile || restoring}
            className="inline-flex items-center gap-2 rounded-lg border border-red-300 bg-white px-5 py-3 text-sm font-semibold text-red-700 disabled:opacity-50"
          >
            <Upload size={16} />
            {restoring ? "Restoring…" : "Restore"}
          </button>
        </div>
      </div>

      {message && <p className="mt-4 rounded-lg border border-[#cfddbc] bg-[#eef6e7] px-4 py-3 text-sm text-[#35571e]">{message}</p>}
      {error && <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* About Page — manage public team profiles & past contributors               */
/* -------------------------------------------------------------------------- */

function TeamProfileCard({ user, isSelf, onSaved }: { user: AuthUser; isSelf: boolean; onSaved: () => void }) {
  const [displayName, setDisplayName] = useState(user.displayName ?? "");
  const [email, setEmail] = useState(user.email ?? "");
  const [phone, setPhone] = useState(user.phone ?? "");
  const [bio, setBio] = useState(user.bio ?? "");
  const [photoUrl, setPhotoUrl] = useState(user.photoUrl ?? "");
  const [role, setRole] = useState<"admin" | "editor">(user.role);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  async function onUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const validationError = validateImageUpload(file);
    if (validationError) {
      alert(validationError);
      event.target.value = "";
      return;
    }
    setUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await uploadPhoto(file.name, String(reader.result ?? ""));
        setPhotoUrl(res.url);
      } catch (err) {
        alert(err instanceof Error ? err.message : "Failed to upload image.");
      } finally {
        setUploading(false);
      }
    };
    reader.onerror = () => {
      alert("Failed to read file.");
      setUploading(false);
    };
    reader.readAsDataURL(file);
  }

  async function save() {
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      alert("Please enter a valid email address.");
      return;
    }
    setSaving(true);
    try {
      await updateUser(user.id, {
        displayName: displayName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        bio: bio.trim(),
        photoUrl: photoUrl.trim(),
        ...(isSelf ? {} : { role }),
      });
      onSaved();
      alert(`Profile saved for ${user.username}.`);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={`${cardClass} p-5`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="font-serif text-lg font-semibold text-stone-950">{user.username}</span>
          {isSelf && <span className="text-xs text-stone-400">(you)</span>}
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
            user.role === "admin" ? "bg-[#35571e]/10 text-[#35571e]" : "bg-stone-100 text-stone-600"
          }`}
        >
          {user.role === "admin" ? <ShieldCheck size={12} /> : <Layers size={12} />}
          {user.role === "admin" ? "Admin" : "Editor"}
        </span>
      </div>

      <div className="mt-4 grid gap-5 md:grid-cols-[200px_1fr]">
        <AssetUploader
          label="Photo"
          value={photoUrl}
          busy={uploading}
          onUpload={onUpload}
          onClear={() => setPhotoUrl("")}
          inputId={`team-photo-${user.id}`}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Display name">
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder={user.username} className={inputClass} />
          </Field>
          <Field label="Role">
            <select
              value={role}
              disabled={isSelf || user.isMaster === true}
              onChange={(e) => setRole(e.target.value as "admin" | "editor")}
              className={selectClass}
              title={isSelf ? "You cannot change your own role" : user.isMaster ? "Protected master account" : undefined}
            >
              <option value="editor">Editor</option>
              <option value="admin">Admin</option>
            </select>
          </Field>
          <Field label="Email">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Contact number">
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Bio" className="sm:col-span-2">
            <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={2} className={inputClass} />
          </Field>
        </div>
      </div>

      <div className="mt-4 flex justify-end">
        <button type="button" onClick={save} disabled={saving || uploading} className="rounded-lg bg-[#4B7A27] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
          {saving ? "Saving..." : "Save profile"}
        </button>
      </div>
    </div>
  );
}

function AboutPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [family, setFamily] = useState<Family | null>(null);
  const [contributors, setContributors] = useState<Contributor[]>([]);
  const [savingContributors, setSavingContributors] = useState(false);
  const [uploadingContributor, setUploadingContributor] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchUsers()
      .then((list) => {
        if (!cancelled) {
          setUsers(list);
          setUsersError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setUsersError(err instanceof Error ? err.message : "Failed to load team.");
      })
      .finally(() => {
        if (!cancelled) setLoadingUsers(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  useEffect(() => {
    let cancelled = false;
    fetchFamily()
      .then((f) => {
        if (cancelled) return;
        setFamily(f);
        setContributors(f.contributors ?? []);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  function addContributor() {
    setContributors((list) => [
      ...list,
      { id: (list.reduce((max, c) => Math.max(max, c.id), 0) || 0) + 1, name: "", role: "", note: "", photoUrl: "" },
    ]);
  }
  function updateContributor(id: number, patch: Partial<Contributor>) {
    setContributors((list) => list.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }
  function removeContributor(id: number) {
    setContributors((list) => list.filter((c) => c.id !== id));
  }
  async function uploadContributorPhoto(event: React.ChangeEvent<HTMLInputElement>, id: number) {
    const file = event.target.files?.[0];
    if (!file) return;
    const validationError = validateImageUpload(file);
    if (validationError) {
      alert(validationError);
      event.target.value = "";
      return;
    }
    setUploadingContributor(id);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await uploadPhoto(file.name, String(reader.result ?? ""));
        updateContributor(id, { photoUrl: res.url });
      } catch (error) {
        alert(error instanceof Error ? error.message : "Failed to upload image.");
      } finally {
        setUploadingContributor(null);
      }
    };
    reader.onerror = () => {
      alert("Failed to read file.");
      setUploadingContributor(null);
    };
    reader.readAsDataURL(file);
  }

  async function saveContributors() {
    if (!family) return;
    setSavingContributors(true);
    try {
      const cleaned = contributors
        .filter((c) => c.name.trim())
        .map((c) => ({
          id: c.id,
          name: c.name.trim(),
          role: c.role?.trim() || "",
          note: c.note?.trim() || "",
          photoUrl: c.photoUrl?.trim() || "",
        }));
      const saved = await saveFamily({ ...family, contributors: cleaned });
      setFamily(saved);
      setContributors(saved.contributors ?? cleaned);
      alert("Contributors saved.");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to save contributors.");
    } finally {
      setSavingContributors(false);
    }
  }

  return (
    <>
      <PageTitle eyebrow="Public Page" title="About Page" />
      <p className="-mt-2 mb-5 max-w-2xl text-sm text-stone-500">
        Everything here is editable and feeds the public About page — no values are hardcoded. Set each team
        member's photo, name, email and contact, and list the elders or authors whose work this archive builds on.
      </p>

      <div className="flex items-center gap-2">
        <IdCard size={18} className="text-[#4B7A27]" />
        <h2 className="font-serif text-2xl font-semibold text-stone-950">Team Profiles</h2>
      </div>
      <p className="mt-1 text-sm text-stone-500">Admins and editors shown publicly on the About page.</p>

      {loadingUsers ? (
        <p className="mt-4 text-sm text-stone-500">Loading team...</p>
      ) : usersError ? (
        <p className="mt-4 text-sm text-red-700">{usersError}</p>
      ) : (
        <div className="mt-4 grid gap-4">
          {users.map((u) => (
            <TeamProfileCard key={u.id} user={u} isSelf={currentUser?.id === u.id} onSaved={() => setRefreshKey((k) => k + 1)} />
          ))}
        </div>
      )}

      <div className="mt-10 flex items-center gap-2">
        <BookOpen size={18} className="text-[#9a7b3f]" />
        <h2 className="font-serif text-2xl font-semibold text-stone-950">Previous Contributors</h2>
      </div>
      <p className="mt-1 text-sm text-stone-500">Authors, elders, and record keepers whose work this archive builds upon.</p>

      <div className="mt-4 grid gap-4">
        {contributors.length === 0 && (
          <p className="rounded-lg border border-dashed border-stone-300 bg-[#fbf8f1] px-4 py-6 text-center text-sm text-stone-500">
            No contributors added yet. Add the people whose earlier work this archive builds upon.
          </p>
        )}
        {contributors.map((c) => (
          <div key={c.id} className={`${cardClass} p-4`}>
            <div className="flex items-start gap-4">
              <div className="shrink-0">
                {resolvePhotoUrl(c.photoUrl) ? (
                  <img src={resolvePhotoUrl(c.photoUrl)} alt={c.name} className="h-16 w-16 rounded-full border border-stone-200 object-cover" />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-full border border-stone-200 bg-[#fbf8f1] text-xs text-stone-400">No photo</div>
                )}
                <label className="mt-2 block cursor-pointer text-center text-[11px] font-semibold text-[#4B7A27] hover:underline">
                  {uploadingContributor === c.id ? "Uploading…" : "Upload"}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadContributorPhoto(e, c.id)} disabled={uploadingContributor === c.id} />
                </label>
              </div>
              <div className="grid flex-1 gap-3 sm:grid-cols-2">
                <Field label="Name">
                  <input value={c.name} onChange={(e) => updateContributor(c.id, { name: e.target.value })} className={inputClass} />
                </Field>
                <Field label="Role / Title">
                  <input value={c.role ?? ""} onChange={(e) => updateContributor(c.id, { role: e.target.value })} placeholder="e.g. Author, 2052 BS family book" className={inputClass} />
                </Field>
                <Field label="Note" className="sm:col-span-2">
                  <textarea value={c.note ?? ""} onChange={(e) => updateContributor(c.id, { note: e.target.value })} className={inputClass} rows={2} />
                </Field>
              </div>
              <button
                type="button"
                onClick={() => removeContributor(c.id)}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-500 transition hover:border-red-200 hover:text-red-600"
              >
                <Trash2 size={13} />
                Remove
              </button>
            </div>
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={addContributor}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#b9cda2] px-4 py-2.5 text-sm font-semibold text-[#35571e] transition hover:bg-[#eef6e7]"
          >
            <Plus size={15} />
            Add contributor
          </button>
          <button
            type="button"
            onClick={saveContributors}
            disabled={savingContributors || !family}
            className="rounded-lg bg-[#4B7A27] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {savingContributors ? "Saving..." : "Save contributors"}
          </button>
        </div>
      </div>
    </>
  );
}

function SettingsPage() {
  const savedFamilyRaw = typeof window !== "undefined" ? localStorage.getItem("hamro_family_data") : null;
  const savedFamily: (typeof defaultFamily & StoredFamilyExtras) = savedFamilyRaw
    ? { ...defaultFamily, ...JSON.parse(savedFamilyRaw) }
    : { ...defaultFamily, ...readStoredFamily() };

  // Identity (persisted to the backend via PUT /family + local cache)
  const [familyName, setFamilyName] = useState<string>(savedFamily?.familyName ?? defaultFamily.familyName);
  const [subdomain, setSubdomain] = useState<string>(savedFamily?.subdomain ?? defaultFamily.subdomain);
  const [description, setDescription] = useState<string>(savedFamily?.description ?? defaultFamily.description);

  // Branding + contact + visibility (persisted in local family cache; the backend
  // /family route does not store these fields, so we keep them client-side only).
  const [logo, setLogo] = useState<string>(savedFamily.logo ?? "");
  const [favicon, setFavicon] = useState<string>(savedFamily.favicon ?? "");
  const [contactEmail, setContactEmail] = useState<string>(savedFamily.contactEmail ?? "");
  const [contactPhone, setContactPhone] = useState<string>(savedFamily.contactPhone ?? "");
  const [showDob, setShowDob] = useState<boolean>(savedFamily.showDob ?? true);
  const [showAddress, setShowAddress] = useState<boolean>(savedFamily.showAddress ?? true);
  const [showContact, setShowContact] = useState<boolean>(savedFamily.showContact ?? false);

  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);

  async function handleAssetUpload(
    event: React.ChangeEvent<HTMLInputElement>,
    setValue: (url: string) => void,
    setBusy: (busy: boolean) => void
  ) {
    const file = event.target.files?.[0];
    if (!file) return;
    const validationError = validateImageUpload(file);
    if (validationError) {
      alert(validationError);
      event.target.value = "";
      return;
    }
    setBusy(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await uploadPhoto(file.name, String(reader.result ?? ""));
        setValue(res.url);
      } catch (error) {
        alert(error instanceof Error ? error.message : "Failed to upload image.");
      } finally {
        setBusy(false);
      }
    };
    reader.onerror = () => {
      alert("Failed to read file.");
      setBusy(false);
    };
    reader.readAsDataURL(file);
  }

  function saveSettings() {
    if (contactEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
      alert("Please enter a valid contact email address.");
      return;
    }
    const nextFamily = {
      ...defaultFamily,
      familyName: familyName.trim() || "FamilyName",
      subdomain: subdomain.trim() || "familyname",
      description: description.trim(),
      logo: logo.trim() || undefined,
      favicon: favicon.trim() || undefined,
      contactEmail: contactEmail.trim() || undefined,
      contactPhone: contactPhone.trim() || undefined,
      showDob,
      showAddress,
      showContact,
    };
    localStorage.setItem("hamro_family_data", JSON.stringify(nextFamily));
    // Backend only persists identity fields; it ignores the extras.
    saveFamily(nextFamily).catch(() => undefined);
    alert("Settings saved.");
  }

  function resetSettings() {
    setFamilyName(defaultFamily.familyName);
    setSubdomain(defaultFamily.subdomain);
    setDescription(defaultFamily.description);
    setLogo("");
    setFavicon("");
    setContactEmail("");
    setContactPhone("");
    setShowDob(true);
    setShowAddress(true);
    setShowContact(false);
    localStorage.removeItem("hamro_family_data");
    alert("Settings reset to defaults.");
  }

  const visibilityToggles = [
    { label: "Show date of birth", description: "Display each member's DOB on public profiles.", value: showDob, set: setShowDob },
    { label: "Show address", description: "Display district, municipality and ward publicly.", value: showAddress, set: setShowAddress },
    { label: "Show contact details", description: "Display mobile and email on public profiles.", value: showContact, set: setShowContact },
  ];

  return (
    <>
      <PageTitle eyebrow="Configuration" title="Settings" />

      <SettingsCard title="Archive Identity" description="The name, address and description of your family archive.">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Family Name">
            <input value={familyName} onChange={(event) => setFamilyName(event.target.value)} className={inputClass} />
          </Field>
          <Field label="Subdomain">
            <input value={subdomain} onChange={(event) => setSubdomain(event.target.value)} className={inputClass} />
          </Field>
          <Field label="Description" className="md:col-span-2">
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} className={inputClass} rows={4} />
          </Field>
        </div>
      </SettingsCard>

      <SettingsCard title="Branding" description="Logo and favicon shown across the public archive.">
        <div className="grid gap-6 sm:grid-cols-2">
          <AssetUploader
            label="Logo"
            value={logo}
            busy={uploadingLogo}
            onUpload={(e) => handleAssetUpload(e, setLogo, setUploadingLogo)}
            onClear={() => setLogo("")}
            inputId="settings-logo-upload"
          />
          <AssetUploader
            label="Favicon"
            value={favicon}
            busy={uploadingFavicon}
            onUpload={(e) => handleAssetUpload(e, setFavicon, setUploadingFavicon)}
            onClear={() => setFavicon("")}
            inputId="settings-favicon-upload"
          />
        </div>
      </SettingsCard>

      <HeroSlidesCard />

      <SettingsCard title="Contact Information" description="Shown to visitors who want to reach the archive keepers.">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Contact Email">
            <input type="email" value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} className={inputClass} />
          </Field>
          <Field label="Contact Phone">
            <input value={contactPhone} onChange={(event) => setContactPhone(event.target.value)} className={inputClass} />
          </Field>
        </div>
      </SettingsCard>

      <SettingsCard title="Public Visibility" description="Control which personal details appear on the public site.">
        <div className="grid gap-3">
          {visibilityToggles.map((toggle) => (
            <label
              key={toggle.label}
              className="flex items-center justify-between gap-4 rounded-lg border border-stone-200 bg-[#fbf8f1] px-4 py-3"
            >
              <span>
                <span className="block text-sm font-semibold text-stone-900">{toggle.label}</span>
                <span className="block text-sm text-stone-500">{toggle.description}</span>
              </span>
              <input
                type="checkbox"
                checked={toggle.value}
                onChange={(event) => toggle.set(event.target.checked)}
                className="h-5 w-5"
              />
            </label>
          ))}
        </div>
      </SettingsCard>

      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={saveSettings} className="rounded-lg bg-[#4B7A27] px-5 py-3 text-sm font-semibold text-white">
          Save Settings
        </button>
        <button type="button" onClick={resetSettings} className="rounded-lg border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-800">
          Reset Defaults
        </button>
      </div>

      <ChangePasswordCard />
    </>
  );
}

function downloadTemplate() {
  const headers = ["Full Name", "Gender", "Father Name", "Profession", "District", "Municipality", "Ward", "DOB", "Status"];
  downloadCsv("members-import-template.csv", `${headers.join(",")}\n`);
}

function parseCSV(text: string): ImportRow[] {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== "");
  if (lines.length === 0) return [];
  const header = lines[0].split(",").map((item) => item.trim().toLowerCase());
  const indices: Record<string, number> = {};
  header.forEach((item, index) => {
    indices[item] = index;
  });
  return lines.slice(1).map((line, index) => {
    const cols = line.split(",").map((item) => item.trim());
    return {
      fullName: cols[indices["full name"]] ?? "",
      gender: cols[indices.gender] ?? "",
      fatherName: cols[indices["father name"]] ?? "",
      profession: cols[indices.profession] ?? "",
      district: cols[indices.district] ?? "",
      municipality: cols[indices.municipality] ?? "",
      ward: cols[indices.ward] ?? "",
      dob: cols[indices.dob] ?? "",
      status: cols[indices.status] ?? "",
      __line: index + 2,
    };
  });
}

function validateImportRows(rows: ImportRow[], members: Person[]) {
  const errors: Record<number, string[]> = {};
  const existingNames = new Map<string, number>();
  members.forEach((member) => existingNames.set(member.fullName.trim().toLowerCase(), member.id));
  const addedNames = new Map<string, number>();
  let tempId = Math.max(0, ...members.map((member) => member.id)) + 1;
  const hasExistingRoot = members.some((member) => member.fatherId == null);
  let rootFatherInFile = 0;

  rows.forEach((row, index) => {
    const rowErrors: string[] = [];
    if (!row.fullName.trim()) rowErrors.push("Full Name is required.");
    if (row.gender !== "Male" && row.gender !== "Female") rowErrors.push("Gender must be Male or Female.");

    const fatherName = row.fatherName.trim();
    if (!fatherName) {
      rootFatherInFile += 1;
      if ((hasExistingRoot ? 1 : 0) + rootFatherInFile > 1) {
        rowErrors.push("Only one root father is allowed.");
      }
    } else {
      const fatherKey = fatherName.toLowerCase();
      if (!existingNames.has(fatherKey) && !addedNames.has(fatherKey)) {
        rowErrors.push("Father must exist already or appear earlier in the file.");
      } else {
        const existingFather = members.find((member) => member.id === existingNames.get(fatherKey));
        const importedFather = rows.find((candidate, candidateIndex) => candidateIndex < index && candidate.fullName.trim().toLowerCase() === fatherKey);
        if ((existingFather?.gender ?? importedFather?.gender) !== "Male") {
          rowErrors.push("Father must be male.");
        }
      }
    }

    if (rowErrors.length > 0) {
      errors[index] = rowErrors;
    } else {
      addedNames.set(row.fullName.trim().toLowerCase(), tempId++);
    }
  });

  return errors;
}

function exportMembers(exportRows: Person[], allMembers: Person[]) {
  if (exportRows.length === 0) {
    alert("No members to export.");
    return;
  }

  const headerKeys = [
    "Full Name",
    "Gender",
    "Father Name",
    "Profession",
    "District",
    "Municipality",
    "Ward",
    "DOB",
    "Status",
    "Mobile",
    "Email",
    "ExtraDetails",
    "GenerationLevel",
    "Photo",
  ];
  const rows = exportRows.map((member) => ({
    "Full Name": member.fullName,
    Gender: member.gender,
    "Father Name": member.fatherId ? allMembers.find((item) => item.id === member.fatherId)?.fullName ?? "" : "",
    Profession: member.profession ?? "",
    District: member.address?.district ?? "",
    Municipality: member.address?.municipality ?? "",
    Ward: member.address?.ward?.toString() ?? "",
    DOB: member.dob ?? "",
    Status: member.isDeceased ? "Deceased" : "Alive",
    Mobile: member.mobile ?? "",
    Email: member.email ?? "",
    ExtraDetails: member.extraDetails ?? "",
    GenerationLevel: member.generationLevel?.toString() ?? "",
    Photo: member.photo ?? "",
  }));
  const csvText = `${headerKeys.join(",")}\n${rows
    .map((row) => headerKeys.map((key) => escapeCell(row[key as keyof typeof row])).join(","))
    .join("\n")}`;
  downloadCsv("members-export.csv", csvText);
}

function escapeCell(value: unknown) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

function isValidUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function downloadCsv(fileName: string, text: string) {
  const blob = new Blob([text], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default Admin;
