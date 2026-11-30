"use client";

import { useState } from "react";
import {
  Radio,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
  ArrowRight,
  Phone,
  User,
  Building2,
  KeyRound,
} from "lucide-react";
import type { UserProfile } from "@/types/runner";

interface AuthGateProps {
  mode: "supabase" | "demo";
  pendingJoinCode: string | null;
  prefilledName: string;
  demoPersonas: UserProfile[];
  onSignInWithName: (
    name: string,
    phone: string,
    hostelOrDept: string,
    pin: string
  ) => Promise<void>;
  onSignInWithGoogle: () => Promise<void>;
  onSelectDemoPersona?: (userId: string) => Promise<void>;
}

export function AuthGate({
  mode,
  pendingJoinCode,
  prefilledName,
  demoPersonas,
  onSignInWithName,
  onSignInWithGoogle,
  onSelectDemoPersona,
}: AuthGateProps) {
  const [name, setName] = useState(prefilledName);
  const [pin, setPin] = useState("");
  const [phone, setPhone] = useState("");
  const [hostelOrDept, setHostelOrDept] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter your name so your squad knows who you are.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await onSignInWithName(name, phone, hostelOrDept, pin);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-4 py-10">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
          <Radio className="h-6 w-6" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-zinc-50">
              Relay
            </h1>
            <span className="rounded-full border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[11px] font-medium text-zinc-400">
              IIT Placement War Room
            </span>
          </div>
          <p className="text-xs text-zinc-400">
            Zero-chaos runner coordination for Day 1 &amp; Day 2 interviews
          </p>
        </div>
      </div>

      {pendingJoinCode && (
        <div className="mb-5 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
            <Users className="h-4 w-4" />
            You&apos;ve been invited to Squad{" "}
            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono">
              {pendingJoinCode}
            </span>
          </div>
          <p className="mt-1 text-xs text-emerald-200/80">
            Enter your name below to join as a runner immediately.
          </p>
        </div>
      )}

      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/90 p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-zinc-100">
            Quick Check-In
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[11px] text-zinc-400">
            <Zap className="h-3 w-3 text-amber-400" />
            {mode === "supabase" ? "Live Cloud Sync" : "Instant Demo Mode"}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="checkin-name"
                className="mb-1.5 block text-xs font-medium text-zinc-300"
              >
                Your Name *
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  id="checkin-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Nachiketa / Vijendra"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-9 pr-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="checkin-pin"
                className="mb-1.5 block text-xs font-medium text-zinc-300"
              >
                4-Digit PIN
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  id="checkin-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="e.g. 1234"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-9 pr-3 font-mono text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <p className="text-[11px] text-zinc-500">
            Returning student? Enter the exact same Name (and PIN, if set) to
            automatically recover your War Room &amp; squads.
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="checkin-phone"
                className="mb-1.5 block text-xs font-medium text-zinc-300"
              >
                Phone (for 1-tap call)
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  id="checkin-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-9 pr-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="checkin-dept"
                className="mb-1.5 block text-xs font-medium text-zinc-300"
              >
                Hostel / Dept (optional)
              </label>
              <div className="relative">
                <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  id="checkin-dept"
                  type="text"
                  value={hostelOrDept}
                  onChange={(e) => setHostelOrDept(e.target.value)}
                  placeholder="CSE · Hostel 5"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-9 pr-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60"
          >
            {loading ? "Entering War Room..." : "Enter Relay"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {mode === "supabase" && (
          <>
            <div className="my-4 flex items-center gap-3 text-xs text-zinc-500">
              <div className="h-px flex-1 bg-zinc-800" />
              <span>or</span>
              <div className="h-px flex-1 bg-zinc-800" />
            </div>
            <button
              type="button"
              onClick={async () => {
                setError(null);
                try {
                  await onSignInWithGoogle();
                } catch (err) {
                  setError(
                    err instanceof Error ? err.message : "Google Sign-In failed"
                  );
                }
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-2.5 text-sm font-medium text-zinc-100 transition hover:border-zinc-600 hover:bg-zinc-900"
            >
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Continue with Google
            </button>
          </>
        )}
      </div>

      {mode === "demo" && demoPersonas.length > 0 && onSelectDemoPersona && (
        <div className="mt-5 rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-4">
          <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            1-Click Demo Personas (Try Candidate &amp; Runner)
          </div>
          <p className="mb-3 text-xs text-zinc-400">
            Open two browser tabs — pick{" "}
            <strong className="text-zinc-200">Vijendra</strong> in Tab 1 and{" "}
            <strong className="text-zinc-200">Rahul</strong> in Tab 2 to watch
            real-time sync live.
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {demoPersonas.slice(0, 4).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectDemoPersona(p.id)}
                className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-left transition hover:border-emerald-500/50 hover:bg-zinc-900"
              >
                <div>
                  <div className="text-sm font-medium text-zinc-100">
                    {p.name}
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    {p.hostelOrDept || p.phone}
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-zinc-500" />
              </button>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
