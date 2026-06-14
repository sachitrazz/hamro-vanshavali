import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { KeyRound } from "lucide-react";
import Navbar from "../components/Navbar";
import { resetPassword } from "../lib/api";

const fieldClass =
  "w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-[#4B7A27] focus:ring-2 focus:ring-[#dcebcf]";

function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      await resetPassword(token, password);
      setDone(true);
      setTimeout(() => navigate("/admin/login"), 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reset password.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f4ef] text-stone-950">
      <Navbar />
      <main className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <section className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-[#edf6e7] text-[#35571e]">
            <KeyRound size={22} />
          </div>
          <h1 className="font-serif text-3xl font-semibold">Reset password</h1>

          {!token ? (
            <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              This reset link is missing its token. Please use the link from your email.
            </p>
          ) : done ? (
            <div className="mt-6 rounded-xl border border-[#cfddbc] bg-[#f1f8ea] px-4 py-3 text-sm text-[#35571e]">
              Password updated. Redirecting you to sign in...
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <input
                className={fieldClass}
                placeholder="New password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password"
              />
              <input
                className={fieldClass}
                placeholder="Confirm new password"
                type="password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                autoComplete="new-password"
              />
              {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
              <button
                disabled={submitting}
                className="w-full rounded-xl bg-[#4B7A27] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#3d651f] disabled:cursor-not-allowed disabled:bg-stone-300"
              >
                {submitting ? "Updating..." : "Update password"}
              </button>
            </form>
          )}

          <Link to="/admin/login" className="mt-5 inline-flex text-sm font-semibold text-stone-600 hover:text-stone-950">
            Back to sign in
          </Link>
        </section>
      </main>
    </div>
  );
}

export default ResetPassword;
