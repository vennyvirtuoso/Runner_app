"use client";

import { useState } from "react";
import { Flame, Clock, Info, Send } from "lucide-react";
import { ModalDialog } from "@/components/ModalDialog";
import { cn } from "@/lib/format";
import {
  ROUND_PRESETS,
  RUNNER_QUICK_NOTES,
  type CallUrgency,
  type ShortlistCompany,
} from "@/types/runner";
import type { CreateCallLogInput } from "@/lib/repository";

interface LogCallModalProps {
  open: boolean;
  onClose: () => void;
  squadId: string;
  shortlist: ShortlistCompany[];
  onSubmit: (input: CreateCallLogInput) => Promise<void>;
}

export function LogCallModal({
  open,
  onClose,
  squadId,
  shortlist,
  onSubmit,
}: LogCallModalProps) {
  const [companyName, setCompanyName] = useState("");
  const [roundName, setRoundName] = useState("R1");
  const [venue, setVenue] = useState("");
  const [pocContact, setPocContact] = useState("");
  const [urgency, setUrgency] = useState<CallUrgency>("IMMEDIATE");
  const [scheduledTime, setScheduledTime] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const pickShortlist = (item: ShortlistCompany) => {
    setCompanyName(item.companyName);
    if (item.defaultVenue) setVenue(item.defaultVenue);
    if (item.pocPhone) setPocContact(item.pocPhone);
  };

  const resetForm = () => {
    setCompanyName("");
    setRoundName("R1");
    setVenue("");
    setPocContact("");
    setUrgency("IMMEDIATE");
    setScheduledTime("");
    setMessage("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !message.trim()) return;
    setSaving(true);
    try {
      await onSubmit({
        squadId,
        companyName,
        roundName,
        venue,
        pocContact,
        urgency,
        scheduledTime,
        message,
        claimSelf: true,
      });
      resetForm();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Log Incoming Interview Call"
      subtitle="Candidate sees this immediately when they step out of their interview."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Quick pick from candidate shortlist */}
        {shortlist.length > 0 && (
          <div>
            <span className="mb-1.5 block text-xs font-medium text-zinc-400">
              Quick-Pick from Priority Shortlist
            </span>
            <div className="flex flex-wrap gap-1.5">
              {shortlist.map((c) => {
                const selected =
                  companyName.trim().toLowerCase() ===
                  c.companyName.trim().toLowerCase();
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => pickShortlist(c)}
                    className={cn(
                      "rounded-xl border px-2.5 py-1.5 text-xs font-medium transition",
                      selected
                        ? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                        : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700"
                    )}
                  >
                    <span className="mr-1 font-mono text-[10px] text-indigo-300">
                      #{c.priorityRank}
                    </span>
                    {c.companyName}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Urgency */}
        <div>
          <span className="mb-1.5 block text-xs font-medium text-zinc-300">
            Urgency *
          </span>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                {
                  key: "IMMEDIATE",
                  label: "Immediate",
                  icon: Flame,
                  active:
                    "border-rose-500 bg-rose-500/20 text-rose-200",
                },
                {
                  key: "SCHEDULED",
                  label: "Scheduled",
                  icon: Clock,
                  active:
                    "border-amber-500 bg-amber-500/20 text-amber-200",
                },
                {
                  key: "INFO",
                  label: "FYI / Update",
                  icon: Info,
                  active:
                    "border-sky-500 bg-sky-500/20 text-sky-200",
                },
              ] as const
            ).map(({ key, label, icon: Icon, active }) => (
              <button
                key={key}
                type="button"
                onClick={() => setUrgency(key)}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition",
                  urgency === key
                    ? active
                    : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Company + Round */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="call-company"
              className="mb-1 block text-xs font-medium text-zinc-300"
            >
              Company *
            </label>
            <input
              id="call-company"
              type="text"
              required
              autoFocus
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Jane Street, Microsoft"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="call-round"
              className="mb-1 block text-xs font-medium text-zinc-300"
            >
              Round
            </label>
            <select
              id="call-round"
              value={roundName}
              onChange={(e) => setRoundName(e.target.value)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
            >
              {ROUND_PRESETS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Venue + POC Phone */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="call-venue"
              className="mb-1 block text-xs font-medium text-zinc-300"
            >
              Room / Venue / Meet Link
            </label>
            <input
              id="call-venue"
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g. LHC 204 / Nalanda 302"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="call-poc"
              className="mb-1 block text-xs font-medium text-zinc-300"
            >
              POC Phone (optional)
            </label>
            <input
              id="call-poc"
              type="tel"
              value={pocContact}
              onChange={(e) => setPocContact(e.target.value)}
              placeholder="+91 98..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        {urgency === "SCHEDULED" && (
          <div>
            <label
              htmlFor="call-time"
              className="mb-1 block text-xs font-medium text-zinc-300"
            >
              Scheduled Time / Buffer
            </label>
            <input
              id="call-time"
              type="text"
              value={scheduledTime}
              onChange={(e) => setScheduledTime(e.target.value)}
              placeholder="e.g. 11:30 AM or After 20 mins"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        )}

        {/* Quick note chips */}
        <div>
          <span className="mb-1.5 block text-xs font-medium text-zinc-400">
            1-Tap POC Update Chips
          </span>
          <div className="flex flex-wrap gap-1.5">
            {RUNNER_QUICK_NOTES.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() =>
                  setMessage((prev) =>
                    prev.trim() ? `${prev.trim()}. ${chip}` : chip
                  )
                }
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[11px] text-zinc-300 transition hover:border-emerald-500/50 hover:text-emerald-200"
              >
                + {chip}
              </button>
            ))}
          </div>
        </div>

        {/* Message */}
        <div>
          <label
            htmlFor="call-msg"
            className="mb-1 block text-xs font-medium text-zinc-300"
          >
            What did the POC say &amp; what did you tell them? *
          </label>
          <textarea
            id="call-msg"
            required
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="e.g. Told POC you're in Google R2. They kept you next in queue — come right after!"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60"
        >
          <Send className="h-4 w-4" />
          {saving ? "Logging Call..." : "Post Call Card to War Room"}
        </button>
      </form>
    </ModalDialog>
  );
}
