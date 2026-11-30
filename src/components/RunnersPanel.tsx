"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  MessageCircle,
  PhoneCall,
  Share2,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { buildWhatsAppInviteUrl } from "@/lib/format";
import type { SquadBundle } from "@/types/runner";

interface RunnersPanelProps {
  bundle: SquadBundle;
  currentUserId: string;
  onAddPendingRunner: (
    name: string,
    phone: string,
    note: string
  ) => Promise<void>;
  onRemovePendingRunner: (pendingId: string) => Promise<void>;
  onRemoveMember: (memberId: string) => Promise<void>;
}

export function RunnersPanel({
  bundle,
  currentUserId,
  onAddPendingRunner,
  onRemovePendingRunner,
  onRemoveMember,
}: RunnersPanelProps) {
  const isCandidate = bundle.myRole === "CANDIDATE";
  const candidate = bundle.members.find((m) => m.role === "CANDIDATE");
  const runners = bundle.members.filter((m) => m.role === "RUNNER");

  const [copiedType, setCopiedType] = useState<"code" | "link" | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [adding, setAdding] = useState(false);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://relay.vercel.app";

  const copyText = async (text: string, kind: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(kind);
      setTimeout(() => setCopiedType(null), 1800);
    } catch {
      // Clipboard may be unavailable in insecure context
    }
  };

  const handleAddRunner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setAdding(true);
    try {
      await onAddPendingRunner(name, phone, note);
      setName("");
      setPhone("");
      setNote("");
    } finally {
      setAdding(false);
    }
  };

  return (
    <section className="space-y-5">
      {/* Squad Invite Card */}
      <div className="rounded-2xl border border-emerald-500/35 bg-gradient-to-br from-emerald-950/35 via-zinc-900 to-zinc-900 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
              War Room Invite Code
            </span>
            <div className="mt-1 flex items-center gap-2">
              <span className="font-mono text-2xl font-bold tracking-widest text-zinc-50">
                {bundle.squad.inviteCode}
              </span>
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              Share this code or link with your runners so they get live status
              updates and can log incoming company calls.
            </p>
          </div>
        </div>

        <div className="mt-3.5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => copyText(bundle.squad.inviteCode, "code")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold text-zinc-200 transition hover:border-zinc-500"
          >
            {copiedType === "code" ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedType === "code" ? "Copied Code" : "Copy Code"}
          </button>

          <button
            type="button"
            onClick={() =>
              copyText(
                `${origin}/?join=${encodeURIComponent(bundle.squad.inviteCode)}`,
                "link"
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold text-zinc-200 transition hover:border-zinc-500"
          >
            {copiedType === "link" ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Share2 className="h-3.5 w-3.5" />
            )}
            {copiedType === "link" ? "Copied Link" : "Copy Invite Link"}
          </button>

          <a
            href={buildWhatsAppInviteUrl(
              candidate?.profile.name ?? bundle.squad.title,
              bundle.squad.inviteCode,
              origin
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-zinc-950 transition hover:bg-emerald-400"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Invite via WhatsApp
          </a>
        </div>
      </div>

      {/* Add Runner Name Form (Candidate only) */}
      {isCandidate && (
        <form
          onSubmit={handleAddRunner}
          className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4"
        >
          <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
            <UserPlus className="h-4 w-4 text-emerald-400" />
            Add a Runner to Your Roster
          </h3>
          <p className="mt-0.5 text-xs text-zinc-400">
            Add your runners&apos; names &amp; phone numbers now — then send
            each one a personal WhatsApp join link.
          </p>

          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Runner Name *"
              className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone (+91...)"
              className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Role (e.g. LHC / Extra Phone)"
              className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={adding}
            className="mt-3 rounded-xl bg-zinc-100 px-4 py-2 text-xs font-bold text-zinc-950 transition hover:bg-white disabled:opacity-60"
          >
            {adding ? "Adding..." : "+ Add Runner"}
          </button>
        </form>
      )}

      {/* Joined / Active Runners */}
      <div className="space-y-2.5">
        <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          <Users className="h-3.5 w-3.5" />
          Active Squad Members ({bundle.members.length})
        </h3>

        {candidate && (
          <div className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/70 px-4 py-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-zinc-100">
                  {candidate.profile.name}
                </span>
                <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-200">
                  Candidate
                </span>
              </div>
              {candidate.profile.hostelOrDept && (
                <p className="text-xs text-zinc-500">
                  {candidate.profile.hostelOrDept}
                </p>
              )}
            </div>
            {candidate.profile.phone && (
              <a
                href={`tel:${candidate.profile.phone}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-emerald-500/50 hover:text-emerald-300"
              >
                <PhoneCall className="h-3.5 w-3.5" />
                Call
              </a>
            )}
          </div>
        )}

        {runners.map((runner) => (
          <div
            key={runner.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/80 px-4 py-3"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="text-sm font-semibold text-zinc-100">
                  {runner.profile.name}
                </span>
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  Joined
                </span>
              </div>
              <p className="mt-0.5 text-xs text-zinc-400">
                {runner.runnerNote || "Runner online & ready"}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {runner.profile.phone && (
                <a
                  href={`tel:${runner.profile.phone}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-emerald-500/50 hover:text-emerald-300"
                >
                  <PhoneCall className="h-3.5 w-3.5" />
                  Call
                </a>
              )}
              {(isCandidate || runner.userId === currentUserId) && (
                <button
                  type="button"
                  onClick={() => onRemoveMember(runner.id)}
                  aria-label={`Remove ${runner.profile.name}`}
                  className="rounded-xl border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-500 hover:border-rose-500/40 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Pre-Added / Invited Runners */}
      {bundle.pendingRunners.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Added Runners (Pending App Join · {bundle.pendingRunners.length})
          </h3>
          {bundle.pendingRunners.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 px-4 py-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-zinc-200">
                    {p.name}
                  </span>
                  <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] text-zinc-400">
                    Not joined yet
                  </span>
                </div>
                {p.runnerNote && (
                  <p className="mt-0.5 text-xs text-zinc-500">{p.runnerNote}</p>
                )}
              </div>

              <div className="flex items-center gap-2">
                {p.phone && (
                  <a
                    href={`tel:${p.phone}`}
                    className="inline-flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-300 hover:text-emerald-300"
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                    Call
                  </a>
                )}
                <a
                  href={buildWhatsAppInviteUrl(
                    candidate?.profile.name ?? bundle.squad.title,
                    bundle.squad.inviteCode,
                    origin,
                    p.name
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Send Link
                </a>
                {isCandidate && (
                  <button
                    type="button"
                    onClick={() => onRemovePendingRunner(p.id)}
                    aria-label={`Remove ${p.name}`}
                    className="rounded-xl border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-500 hover:border-rose-500/40 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
