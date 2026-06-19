import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2, LockKeyhole, Users, Layers, GitBranch } from "lucide-react";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import { familyArchiveName, readStoredFamily } from "../lib/family";
import { fetchFamily, fetchMembers } from "../lib/api";
import type { Family } from "../types/family";

function AdminLogin() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [family, setFamily] = useState<Family>(() => readStoredFamily());
  const [memberCount, setMemberCount] = useState<number | null>(null);
  const [branchCount, setBranchCount] = useState<number | null>(null);
  const [generationCount, setGenerationCount] = useState<number | null>(null);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ username?: string; password?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Pull live archive identity + stats so the sign-in panel reflects the real
  // family. Falls back silently to the locally stored family if the API is down.
  useEffect(() => {
    let cancelled = false;
    fetchFamily()
      .then((data) => {
        if (cancelled) return;
        setFamily(data);
      })
      .catch(() => undefined);
    // Stats are derived from the live member list — the family record's
    // totalMembers/totalGenerations are denormalized and can be stale.
    fetchMembers()
      .then((members) => {
        if (cancelled) return;
        setMemberCount(members.length);
        const branches = members.filter((member) =>
          members.some((child) => child.fatherId === member.id)
        ).length;
        setBranchCount(branches);
        const generations = members.length
          ? Math.max(0, ...members.map((member) => member.generationLevel))
          : 0;
        setGenerationCount(generations);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  function validate() {
    const next: { username?: string; password?: string } = {};
    if (!username.trim()) next.username = "Username is required.";
    if (!password) next.password = "Password is required.";
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!validate()) return;
    setSubmitting(true);
    const result = await login(username.trim(), password);
    setSubmitting(false);
    if (result.ok) {
      navigate("/admin");
      return;
    }
    setError(result.message);
  }

  const stats = [
    { label: "Members", value: memberCount, icon: Users },
    { label: "Branches", value: branchCount, icon: GitBranch },
    { label: "Generations", value: generationCount, icon: Layers },
  ];

  return (
    <div className="min-h-screen bg-[#f7f4ef] text-stone-950">
      <Navbar />
      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_420px] lg:px-8">
        {/* Left: archive identity + live stats */}
        <section className="overflow-hidden rounded-2xl border border-stone-200 bg-[#33521c] text-white">
          <div className="flex h-full flex-col bg-[radial-gradient(120%_120%_at_0%_0%,rgba(154,123,63,0.35),transparent_55%)] p-8 sm:p-10">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#cfddbc]">Admin Console</p>
            <h1 className="mt-3 font-serif text-5xl font-semibold leading-tight">{familyArchiveName(family)}</h1>
            <p className="mt-4 max-w-md text-sm leading-6 text-[#e6ecda]">
              {family.description || "A living archive of family records, branches, portraits, and stories."}
            </p>

            <div className="mt-8 grid max-w-md gap-3 sm:grid-cols-3">
              {stats.map(({ label, value, icon: Icon }) => (
                <div key={label} className="rounded-xl border border-white/15 bg-white/10 px-4 py-4 backdrop-blur-sm">
                  <Icon size={18} className="text-[#d6c08a]" />
                  <p className="mt-2 font-serif text-3xl font-semibold leading-none">{value ?? "—"}</p>
                  <p className="mt-1 text-xs font-medium uppercase tracking-[0.12em] text-[#cfddbc]">{label}</p>
                </div>
              ))}
            </div>

            <div className="mt-auto pt-10">
              <p className="border-l-2 border-[#9a7b3f] pl-4 font-serif text-lg italic leading-7 text-[#f3eede]">
                “A family that knows its roots stands tall through every season.”
              </p>
            </div>
          </div>
        </section>

        {/* Right: sign-in form */}
        <section className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-[#edf6e7] text-[#35571e]">
            <LockKeyhole size={22} />
          </div>
          <h2 className="font-serif text-3xl font-semibold">Sign in</h2>
          <p className="mt-1 text-sm text-stone-500">Access the archive administration console.</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="admin-username" className="mb-2 block text-sm font-semibold text-stone-700">
                Username
              </label>
              <input
                id="admin-username"
                className={`w-full rounded-xl border px-4 py-3 outline-none transition focus:ring-2 ${
                  fieldErrors.username
                    ? "border-red-300 focus:border-red-400 focus:ring-red-100"
                    : "border-stone-300 focus:border-[#4B7A27] focus:ring-[#dcebcf]"
                }`}
                placeholder="admin"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (fieldErrors.username) setFieldErrors((f) => ({ ...f, username: undefined }));
                }}
                autoComplete="username"
                disabled={submitting}
              />
              {fieldErrors.username && <p className="mt-1.5 text-sm text-red-700">{fieldErrors.username}</p>}
            </div>

            <div>
              <label htmlFor="admin-password" className="mb-2 block text-sm font-semibold text-stone-700">
                Password
              </label>
              <input
                id="admin-password"
                className={`w-full rounded-xl border px-4 py-3 outline-none transition focus:ring-2 ${
                  fieldErrors.password
                    ? "border-red-300 focus:border-red-400 focus:ring-red-100"
                    : "border-stone-300 focus:border-[#4B7A27] focus:ring-[#dcebcf]"
                }`}
                placeholder="••••••••"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((f) => ({ ...f, password: undefined }));
                }}
                autoComplete="current-password"
                disabled={submitting}
              />
              {fieldErrors.password && <p className="mt-1.5 text-sm text-red-700">{fieldErrors.password}</p>}
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                {error}
              </div>
            )}

            <button
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#4B7A27] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#3d651f] disabled:cursor-not-allowed disabled:bg-stone-300"
            >
              {submitting && <Loader2 size={16} className="animate-spin" />}
              {submitting ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <div className="mt-5 flex items-center justify-between">
            <Link to="/" className="inline-flex text-sm font-semibold text-stone-600 hover:text-stone-950">
              Return to archive
            </Link>
            <Link to="/admin/forgot-password" className="inline-flex text-sm font-semibold text-[#35571e] hover:underline">
              Forgot password?
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

export default AdminLogin;
