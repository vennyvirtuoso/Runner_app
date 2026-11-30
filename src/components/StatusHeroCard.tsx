"use client";

import { useState } from "react";
import {
  Clock,
  LogOut,
  MapPin,
  PhoneCall,
  Play,
  Coffee,
  Navigation,
  Trophy,
  CheckCircle2,
  Pencil,
} from "lucide-react";
import { cn, formatElapsed } from "@/lib/format";
import {
  RUNNER_LOCATION_PRESETS,
  STATUS_META,
  type CandidateStatus,
  type SquadBundle,
} from "@/types/runner";

interface StatusHeroCardProps {
  bundle: SquadBundle;
  currentUserId: string;
  nowMs: number;
  onQuickFree: () => Promise<void>;
  onOpenStatusModal: (targetStatus: CandidateStatus) => void;
  onUpdateRunnerNote: (note: string) => Promise<void>;
}

export function StatusHeroCard({
  bundle,
  currentUserId,
  nowMs,
  onQuickFree,
  onOpenStatusModal,
  onUpdateRunnerNote,
}: StatusHeroCardProps) {
  const { squad, myRole, members } = bundle;
  const meta = STATUS_META[squad.status];
  const isCandidate = myRole === "CANDIDATE";

  const candidateMember = members.find((m) => m.role === "CANDIDATE");
  const myMember = members.find((m) => m.userId === currentUserId);
  const [editingNote, setEditingNote] = useState(false);
  const [runnerNoteDraft, setRunnerNoteDraft] = useState(
    myMember?.runnerNote ?? ""
  );
  const [busy, setBusy] = useState(false);

  const unseenCount = bundle.callLogs.filter(
    (c) => c.state === "PENDING"
  ).length;

  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-2xl border bg-gradient-to-br p-5 shadow-xl transition-all",
        meta.cardClass
      )}
    >
      {/* Top row: Status pill + live elapsed timer */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide",
              meta.badgeClass
            )}
          >
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                meta.dotClass,
                squad.status === "IN_INTERVIEW" && "animate-ping"
              )}
            />
            {meta.label}
          </span>
          {!isCandidate && (
            <span className="rounded-full border border-zinc-700/80 bg-zinc-900/70 px-2.5 py-1 text-[11px] font-medium text-zinc-300">
              Runner View
            </span>
          )}
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-950/80 px-3 py-1 font-mono text-xs text-zinc-200">
          <Clock className="h-3.5 w-3.5 text-zinc-400" />
          <span>{formatElapsed(squad.statusStartedAt, nowMs)}</span>
        </div>
      </div>

      {/* Main current activity details */}
      <div className="mt-4">
        <h2 className="text-xl font-bold tracking-tight text-zinc-50 sm:text-2xl">
          {squad.status === "IN_INTERVIEW" ? (
            <>
              {squad.currentCompany || "Interview in Progress"}
              {squad.currentRound && (
                <span className="ml-2 rounded-lg border border-rose-400/40 bg-rose-500/20 px-2 py-0.5 text-sm font-semibold text-rose-200">
                  {squad.currentRound}
                </span>
              )}
            </>
          ) : squad.status === "ON_THE_WAY" ? (
            <>
              Heading to {squad.currentCompany || "Next Venue"}
              {squad.currentRound && (
                <span className="ml-2 text-base font-semibold text-amber-200">
                  ({squad.currentRound})
                </span>
              )}
            </>
          ) : squad.status === "DONE" ? (
            <>
              Placement Locked!{" "}
              {squad.currentCompany && (
                <span className="text-violet-300">· {squad.currentCompany}</span>
              )}
            </>
          ) : (
            <>
              {candidateMember?.profile.name ?? squad.title} is{" "}
              <span className="text-emerald-300">
                {squad.status === "BREAK" ? "on a quick break" : "available"}
              </span>
            </>
          )}
        </h2>

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-300">
          {squad.currentLocation && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-zinc-400" />
              {squad.currentLocation}
            </span>
          )}
          {squad.statusNote && (
            <span className="text-zinc-400">“{squad.statusNote}”</span>
          )}
        </div>
      </div>

      {/* Role-specific primary controls */}
      {isCandidate ? (
        <div className="mt-5 space-y-3">
          {squad.status === "IN_INTERVIEW" ? (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onQuickFree();
                } finally {
                  setBusy(false);
                }
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3.5 text-sm font-bold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 active:scale-[0.99] disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" />
              I&apos;m Out — Mark FREE &amp; Alert Runners
              {unseenCount > 0 && (
                <span className="ml-1 rounded-full bg-zinc-950/20 px-2 py-0.5 text-xs">
                  {unseenCount} waiting
                </span>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenStatusModal("IN_INTERVIEW")}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-500 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-rose-500/20 transition hover:bg-rose-400 active:scale-[0.99]"
            >
              <Play className="h-4 w-4 fill-current" />
              Going Into Interview (Alert Runners)
            </button>
          )}

          {/* Secondary quick state pills */}
          <div className="grid grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => onQuickFree()}
              className={cn(
                "flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs font-medium transition",
                squad.status === "FREE"
                  ? "border-emerald-500/60 bg-emerald-500/20 text-emerald-200"
                  : "border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:border-zinc-700"
              )}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Free
            </button>
            <button
              type="button"
              onClick={() => onOpenStatusModal("ON_THE_WAY")}
              className={cn(
                "flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs font-medium transition",
                squad.status === "ON_THE_WAY"
                  ? "border-amber-500/60 bg-amber-500/20 text-amber-200"
                  : "border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:border-zinc-700"
              )}
            >
              <Navigation className="h-3.5 w-3.5" />
              Moving
            </button>
            <button
              type="button"
              onClick={() => onOpenStatusModal("BREAK")}
              className={cn(
                "flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs font-medium transition",
                squad.status === "BREAK"
                  ? "border-sky-500/60 bg-sky-500/20 text-sky-200"
                  : "border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:border-zinc-700"
              )}
            >
              <Coffee className="h-3.5 w-3.5" />
              Break
            </button>
            <button
              type="button"
              onClick={() => onOpenStatusModal("DONE")}
              className={cn(
                "flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs font-medium transition",
                squad.status === "DONE"
                  ? "border-violet-500/60 bg-violet-500/20 text-violet-200"
                  : "border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:border-zinc-700"
              )}
            >
              <Trophy className="h-3.5 w-3.5" />
              Offer!
            </button>
          </div>
        </div>
      ) : (
        /* Runner view guidance + personal runner status */
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800/80 bg-zinc-950/70 px-3.5 py-2.5">
            <p className="text-xs leading-relaxed text-zinc-300">
              {meta.runnerHint}
            </p>
            {candidateMember?.profile.phone && (
              <a
                href={`tel:${candidateMember.profile.phone}`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-100 transition hover:border-emerald-500/50 hover:text-emerald-300"
              >
                <PhoneCall className="h-3.5 w-3.5" />
                Call Candidate
              </a>
            )}
          </div>

          <div className="rounded-xl border border-zinc-800/70 bg-zinc-950/50 px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs text-zinc-400">
                Your Runner Tag:{" "}
                <span className="font-medium text-zinc-100">
                  {myMember?.runnerNote || "Not set"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRunnerNoteDraft(myMember?.runnerNote ?? "");
                  setEditingNote((v) => !v);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300"
              >
                <Pencil className="h-3 w-3" />
                {editingNote ? "Close" : "Update"}
              </button>
            </div>

            {editingNote && (
              <div className="mt-2.5 space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {RUNNER_LOCATION_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={async () => {
                        setRunnerNoteDraft(preset);
                        await onUpdateRunnerNote(preset);
                        setEditingNote(false);
                      }}
                      className="rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-300 hover:border-emerald-500/50 hover:text-emerald-200"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await onUpdateRunnerNote(runnerNoteDraft);
                    setEditingNote(false);
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={runnerNoteDraft}
                    onChange={(e) => setRunnerNoteDraft(e.target.value)}
                    placeholder="e.g. Outside Room 204 with resumes"
                    className="flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
                  >
                    Save
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
