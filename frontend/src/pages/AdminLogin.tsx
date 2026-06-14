import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LockKeyhole } from "lucide-react";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import { familyArchiveName, readStoredFamily } from "../lib/family";

function AdminLogin() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const family = readStoredFamily();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const ok = await login(username.trim(), password);
    setSubmitting(false);
    if (ok) navigate("/admin");
    else setError("Invalid admin credentials.");
  }

  return (
    <div className="min-h-screen bg-[#f7f4ef] text-stone-950">
      <Navbar />
      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_420px] lg:px-8">
        <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
          <div className="h-full bg-[linear-gradient(135deg,#fffaf0_0%,#edf6e7_48%,#e8f0fb_100%)] p-8 sm:p-10">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">Admin</p>
            <h1 className="mt-3 font-serif text-5xl font-semibold">{familyArchiveName(family)}</h1>
            <div className="mt-8 grid max-w-xl gap-3 sm:grid-cols-3">
              {["Records", "Branches", "Settings"].map((item) => (
                <div key={item} className="rounded-xl border border-white/70 bg-white/70 px-4 py-4 text-sm font-semibold text-stone-700">
                  {item}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-stone-200 bg-white p-6">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-[#edf6e7] text-[#35571e]">
            <LockKeyhole size={22} />
          </div>
          <h2 className="font-serif text-3xl font-semibold">Sign in</h2>
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <input
              className="w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-[#4B7A27] focus:ring-2 focus:ring-[#dcebcf]"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
            />
            <input
              className="w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-[#4B7A27] focus:ring-2 focus:ring-[#dcebcf]"
              placeholder="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
            {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
            <button
              disabled={submitting}
              className="w-full rounded-xl bg-[#4B7A27] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#3d651f] disabled:cursor-not-allowed disabled:bg-stone-300"
            >
              {submitting ? "Signing in..." : "Sign in"}
            </button>
          </form>
          <div className="mt-4 flex items-center justify-between">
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
