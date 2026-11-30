"use client";

import { useState } from "react";
import {
  AlertTriangle,
  BellRing,
  Check,
  CheckCheck,
  Clock,
  Flame,
  Info,
  MapPin,
  Navigation,
  PhoneCall,
  UserCheck,
  MessageSquarePlus,
} from "lucide-react";
import {
  cn,
  formatRelativeTime,
  getCompanyPriorityRank,
  sortCallLogs,
} from "@/lib/format";
import type { CallLog, CallState, SquadBundle } from "@/types/runner";

interface CallCardListProps {
  bundle: SquadBundle;
  currentUserId: string;
  nowMs: number;
  onClaimCall: (callId: string) => Promise<void>;
  onUpdateCallState: (
    callId: string,
    state: CallState,
    updatedMessage?: string
  ) => Promise<void>;
  onMarkAllSeen: () => Promise<void>;
  onOpenLogCall: () => void;
}

export function CallCardList({
  bundle,
  currentUserId,
  nowMs,
  onClaimCall,
  onUpdateCallState,
  onMarkAllSeen,
  onOpenLogCall,
}: CallCardListProps) {
  const isCandidate = bundle.myRole === "CANDIDATE";
  const sorted = sortCallLogs(bundle.callLogs, bundle.shortlist);
  const activeCalls = sorted.filter(
    (c) => c.state !== "RESOLVED" && c.state !== "DISMISSED"
  );
  const completedCalls = sorted.filter(
    (c) => c.state === "RESOLVED" || c.state === "DISMISSED"
  );
  const unseenCalls = activeCalls.filter((c) => c.state === "PENDING");

  const [showCompleted, setShowCompleted] = useState(false);
  const [editingCallId, setEditingCallId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");

  const renderUrgencyBadge = (call: CallLog) => {
    if (call.urgency === "IMMEDIATE") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/50 bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-bold text-rose-200">
          <Flame className="h-3 w-3" />
          IMMEDIATE
        </span>
      );
    }
    if (call.urgency === "SCHEDULED") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/45 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
          <Clock className="h-3 w-3" />
          {call.scheduledTime ? call.scheduledTime : "SCHEDULED"}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/40 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-200">
        <Info className="h-3 w-3" />
        INFO
      </span>
    );
  };

  return (
    <section className="space-y-3">
      {/* Walk-Out / Unseen Briefing Banner for Candidate */}
      {isCandidate && unseenCalls.length > 0 && (
        <div className="rounded-2xl border border-amber-500/50 bg-gradient-to-r from-amber-500/15 via-rose-500/10 to-zinc-900 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
                <BellRing className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-amber-100">
                  {bundle.squad.status === "IN_INTERVIEW"
                    ? `${unseenCalls.length} Incoming Call${unseenCalls.length > 1 ? "s" : ""} Queued While Inside`
                    : `Walk-Out Briefing: ${unseenCalls.length} Unseen Call${unseenCalls.length > 1 ? "s" : ""}`}
                </h3>
                <p className="text-xs text-amber-200/80">
                  Sorted by urgency &amp; your company preference rank.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onMarkAllSeen}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-100 transition hover:bg-amber-500/30"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark All Seen
            </button>
          </div>
        </div>
      )}

      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
            Interview Call Queue
          </h3>
          <span className="rounded-full bg-zinc-800 px-2 py-0.5 font-mono text-xs text-zinc-300">
            {activeCalls.length}
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenLogCall}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-zinc-950 shadow-md shadow-emerald-500/15 transition hover:bg-emerald-400"
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          + Log Incoming Call
        </button>
      </div>

      {/* Active Call Cards */}
      {activeCalls.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 px-5 py-8 text-center">
          <p className="text-sm font-medium text-zinc-300">
            No pending interview calls right now.
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            When a company POC calls a runner, they log it here so it&apos;s
            waiting the second the interview ends.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {activeCalls.map((call) => {
            const rank = getCompanyPriorityRank(
              call.companyName,
              bundle.shortlist
            );
            const isPending = call.state === "PENDING";
            const isHeading = call.state === "HEADING_THERE";
            const isClaimedByMe = call.claimedBy === currentUserId;

            return (
              <article
                key={call.id}
                className={cn(
                  "rounded-2xl border p-4 transition-all",
                  call.urgency === "IMMEDIATE" && isPending
                    ? "border-rose-500/50 bg-gradient-to-br from-rose-950/40 via-zinc-900 to-zinc-900 shadow-lg shadow-rose-500/5"
                    : isHeading
                    ? "border-amber-500/50 bg-amber-950/20"
                    : isPending
                    ? "border-zinc-700 bg-zinc-900"
                    : "border-zinc-800 bg-zinc-900/70"
                )}
              >
                {/* Top metadata row */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {renderUrgencyBadge(call)}
                    {rank !== null && (
                      <span className="rounded-full border border-indigo-400/40 bg-indigo-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-indigo-200">
                        #{rank} Pref
                      </span>
                    )}
                    {call.createdDuringInterview && (
                      <span className="rounded-full border border-zinc-700 bg-zinc-950 px-2 py-0.5 text-[10px] font-medium text-zinc-400">
                        While in interview
                      </span>
                    )}
                    {isHeading && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
                        <Navigation className="h-3 w-3" />
                        Heading There
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[11px] text-zinc-400">
                    {formatRelativeTime(call.createdAt, nowMs)}
                  </span>
                </div>

                {/* Company + Venue */}
                <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h4 className="text-base font-bold text-zinc-50">
                      {call.companyName}
                      <span className="ml-2 text-xs font-semibold text-zinc-400">
                        {call.roundName}
                      </span>
                    </h4>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-zinc-400">
                      {call.venue && (
                        <span className="inline-flex items-center gap-1 text-zinc-300">
                          <MapPin className="h-3.5 w-3.5 text-zinc-400" />
                          {call.venue}
                        </span>
                      )}
                      {call.pocContact && (
                        <a
                          href={`tel:${call.pocContact}`}
                          className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                        >
                          <PhoneCall className="h-3 w-3" />
                          POC: {call.pocContact}
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {/* Runner's Message */}
                <p className="mt-3 rounded-xl border border-zinc-800/90 bg-zinc-950/75 px-3.5 py-2.5 text-sm leading-relaxed text-zinc-200">
                  {call.message}
                </p>

                {/* Runner attribution & claim status */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
                  <div className="flex flex-wrap items-center gap-2">
                    <span>
                      Logged by{" "}
                      <strong className="text-zinc-200">
                        {call.createdByName}
                      </strong>
                    </span>
                    <span>·</span>
                    {call.claimedByName ? (
                      <span className="inline-flex items-center gap-1 text-emerald-300">
                        <UserCheck className="h-3.5 w-3.5" />
                        Handling: {call.claimedByName}
                      </span>
                    ) : (
                      <span className="text-amber-300">Unclaimed</span>
                    )}
                  </div>
                </div>

                {/* Inline note editor for runners */}
                {editingCallId === call.id && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!noteDraft.trim()) return;
                      await onUpdateCallState(call.id, call.state, noteDraft);
                      setEditingCallId(null);
                    }}
                    className="mt-3 flex gap-2"
                  >
                    <input
                      type="text"
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Update POC message / new ETA..."
                      className="flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
                    >
                      Save
                    </button>
                  </form>
                )}

                {/* Action buttons */}
                <div className="mt-3.5 flex flex-wrap gap-2">
                  {isCandidate ? (
                    <>
                      {!isHeading && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateCallState(call.id, "HEADING_THERE")
                          }
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3 py-2 text-xs font-bold text-zinc-950 transition hover:bg-amber-300"
                        >
                          <Navigation className="h-3.5 w-3.5" />
                          Go Here Next
                        </button>
                      )}
                      {isPending && (
                        <button
                          type="button"
                          onClick={() => onUpdateCallState(call.id, "SEEN")}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold text-zinc-200 transition hover:border-zinc-500"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Got It
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onUpdateCallState(call.id, "RESOLVED")}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Done
                      </button>
                    </>
                  ) : (
                    <>
                      {!isClaimedByMe && (
                        <button
                          type="button"
                          onClick={() => onClaimCall(call.id)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/50 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          I&apos;m Handling POC
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCallId(
                            editingCallId === call.id ? null : call.id
                          );
                          setNoteDraft(call.message);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:border-zinc-500"
                      >
                        <MessageSquarePlus className="h-3.5 w-3.5" />
                        Update Note
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateCallState(call.id, "RESOLVED")}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-emerald-500/50 hover:text-emerald-200"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Mark Handled
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Completed Calls Toggle */}
      {completedCalls.length > 0 && (
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowCompleted((v) => !v)}
            className="text-xs font-medium text-zinc-500 hover:text-zinc-300"
          >
            {showCompleted ? "Hide" : "Show"} {completedCalls.length} resolved
            call{completedCalls.length > 1 ? "s" : ""}
          </button>

          {showCompleted && (
            <div className="mt-2 space-y-2">
              {completedCalls.map((call) => (
                <div
                  key={call.id}
                  className="rounded-xl border border-zinc-800/70 bg-zinc-900/40 px-3.5 py-2.5 text-xs text-zinc-400"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-zinc-300 line-through">
                      {call.companyName} · {call.roundName}
                    </span>
                    <span className="font-mono text-[11px]">
                      {formatRelativeTime(call.createdAt, nowMs)}
                    </span>
                  </div>
                  <p className="mt-1 text-zinc-500">{call.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
