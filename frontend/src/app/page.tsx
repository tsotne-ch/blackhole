"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LogIn, Sparkles } from "lucide-react";
import { BlackholeLogo } from "@/components/BlackholeLogo";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { API_BASE, checkBackendHealth, login, startInterview } from "@/lib/api";
import { getToken, setAuth, getStoredUser } from "@/lib/auth";

export default function HomePage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [backendOk, setBackendOk] = useState<boolean | null>(null);

  useEffect(() => {
    checkBackendHealth().then(setBackendOk);
    const token = getToken();
    const user = getStoredUser();
    if (token && user) {
      setUsername(user.username);
    }
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const healthy = await checkBackendHealth();
      if (!healthy) {
        throw new Error(
          `Backend is not running at ${API_BASE}. Run npm run dev in the blackhole folder.`,
        );
      }

      const authResult = await login({
        username: username.trim(),
        password,
      });

      setAuth(authResult.token, authResult.user);

      const session = await startInterview();
      sessionStorage.setItem("blackhole_session", session.sessionId);
      router.push(`/interview/${session.sessionId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden">
      <div className="pointer-events-none absolute inset-0 ambient-grid opacity-50" />

      <header className="relative z-10 px-8 py-8">
        <BlackholeLogo />
      </header>

      <div className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-6 pb-20 lg:grid-cols-2 lg:px-10">
        <div className="animate-fade-up">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-white/50">
            <Sparkles className="h-3.5 w-3.5 text-accent-purple" />
            NovaCircuit internship · Live AI voice
          </div>
          <h1 className="text-4xl font-semibold leading-[1.15] tracking-tight text-white sm:text-5xl">
            Sign in to begin your
            <br />
            <span className="bg-gradient-to-r from-accent-purple via-accent-indigo to-accent-blue bg-clip-text text-transparent">
              interview
            </span>
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-white/45">
            Your profile and background are already on file. Sign in, enter the
            live call, and answer each question at your own pace.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-white/40">
            {[
              "Per-question stopwatch during the call",
              "Voice-powered answers with live transcript",
              "HR will follow up on your application status",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <span className="h-1 w-1 rounded-full bg-accent-indigo" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <GlassPanel className="animate-fade-up p-8 [animation-delay:80ms]">
          <div className="mb-6 flex items-center gap-2 text-sm font-medium text-white/70">
            <LogIn className="h-4 w-4 text-accent-indigo" />
            Sign in
          </div>

          {backendOk === false && (
            <div className="mb-5 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-100/90">
              Backend offline at {API_BASE}. Run{" "}
              <code className="text-amber-200">npm run dev</code> in the blackhole folder.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Username">
              <input
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input-field"
                autoComplete="username"
              />
            </Field>

            <Field label="Password">
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
                autoComplete="current-password"
                minLength={6}
              />
            </Field>

            {error && (
              <p className="text-sm text-red-400/90" role="alert">
                {error}
              </p>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? "Connecting…" : "Sign in & enter interview"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </GlassPanel>
      </div>
    </main>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-white/35">
        {label}
      </span>
      {children}
    </label>
  );
}
