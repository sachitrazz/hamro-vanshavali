import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail } from "lucide-react";
import Navbar from "../components/Navbar";
import { forgotPassword } from "../lib/api";

const fieldClass =
  "w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-[#4B7A27] focus:ring-2 focus:ring-[#dcebcf]";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);
    try {
      const res = await forgotPassword(email.trim());
      setMessage(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send reset email.");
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
            <Mail size={22} />
          </div>
          <h1 className="font-serif text-3xl font-semibold">Forgot password</h1>
          <p className="mt-2 text-sm leading-6 text-stone-600">
            Enter the email linked to your account and we'll send a reset link valid for 30 minutes.
          </p>

          {message ? (
            <div className="mt-6 rounded-xl border border-[#cfddbc] bg-[#f1f8ea] px-4 py-3 text-sm text-[#35571e]">{message}</div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <input
                className={fieldClass}
                placeholder="you@example.com"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
              {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
              <button
                disabled={submitting}
                className="w-full rounded-xl bg-[#4B7A27] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#3d651f] disabled:cursor-not-allowed disabled:bg-stone-300"
              >
                {submitting ? "Sending..." : "Send reset link"}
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

export default ForgotPassword;
