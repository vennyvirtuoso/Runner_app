"use client";

import { useEffect, useState } from "react";
import { Radio } from "lucide-react";
import { ModalDialog } from "@/components/ModalDialog";
import { cn } from "@/lib/format";
import {
  ROUND_PRESETS,
  STATUS_META,
  type CandidateStatus,
  type ShortlistCompany,
} from "@/types/runner";
import type { UpdateStatusInput } from "@/lib/repository";

interface StatusUpdateModalProps {
  open: boolean;
  onClose: () => void;
  squadId: string;
  targetStatus: CandidateStatus;
  shortlist: ShortlistCompany[];
  onSubmit: (input: UpdateStatusInput) => Promise<void>;
}

export function StatusUpdateModal({
  open,
  onClose,
  squadId,
  targetStatus,
  shortlist,
  onSubmit,
}: StatusUpdateModalProps) {
  const [company, setCompany] = useState("");
  const [round, setRound] = useState("R1");
  const [location, setLocation] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setCompany("");
      setRound("R1");
      setLocation("");
      setNote("");
    }
  }, [open, targetStatus]);

  const meta = STATUS_META[targetStatus];
  const needsCompany =
    targetStatus === "IN_INTERVIEW" ||
    targetStatus === "ON_THE_WAY" ||
    targetStatus === "DONE";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit({
        squadId,
        status: targetStatus,
        currentCompany: company,
        currentRound: needsCompany && targetStatus !== "DONE" ? round : "",
        currentLocation: location,
        statusNote: note,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={`Update Status: ${meta.label}`}
      subtitle="All your runners will see this live immediately."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {needsCompany && shortlist.length > 0 && (
          <div>
            <span className="mb-1.5 block text-xs font-medium text-zinc-400">
              Tap Company from Your Shortlist
            </span>
            <div className="flex flex-wrap gap-1.5">
              {shortlist.map((c) => {
                const selected =
                  company.trim().toLowerCase() ===
                  c.companyName.trim().toLowerCase();
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setCompany(c.companyName);
                      if (c.defaultVenue) setLocation(c.defaultVenue);
                    }}
                    className={cn(
                      "rounded-xl border px-2.5 py-1.5 text-xs font-medium transition",
                      selected
                        ? "border-rose-400 bg-rose-500/20 text-rose-100"
                        : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700"
                    )}
                  >
                    #{c.priorityRank} {c.companyName}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {needsCompany && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className={targetStatus === "DONE" ? "sm:col-span-3" : "sm:col-span-2"}>
              <label
                htmlFor="status-company"
                className="mb-1 block text-xs font-medium text-zinc-300"
              >
                Company Name {targetStatus === "IN_INTERVIEW" ? "*" : ""}
              </label>
              <input
                id="status-company"
                type="text"
                autoFocus
                required={targetStatus === "IN_INTERVIEW"}
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Google, Jane Street"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {targetStatus !== "DONE" && (
              <div>
                <label
                  htmlFor="status-round"
                  className="mb-1 block text-xs font-medium text-zinc-300"
                >
                  Round
                </label>
                <select
                  id="status-round"
                  value={round}
                  onChange={(e) => setRound(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                >
                  {ROUND_PRESETS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        <div>
          <label
            htmlFor="status-location"
            className="mb-1 block text-xs font-medium text-zinc-300"
          >
            Room / Building / Location
          </label>
          <input
            id="status-location"
            type="text"
            autoFocus={!needsCompany}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. LHC Room 204 / Nalanda Ground Floor"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="status-note"
            className="mb-1 block text-xs font-medium text-zinc-300"
          >
            Quick Note for Runners (optional)
          </label>
          <input
            id="status-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              targetStatus === "IN_INTERVIEW"
                ? "e.g. Phone on silent with Rahul, expected 45 mins"
                : "e.g. Back in 10 mins"
            }
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className={cn(
            "flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition disabled:opacity-60",
            targetStatus === "IN_INTERVIEW"
              ? "bg-rose-500 text-white hover:bg-rose-400"
              : "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
          )}
        >
          <Radio className="h-4 w-4" />
          {saving ? "Broadcasting..." : `Broadcast "${meta.label}"`}
        </button>
      </form>
    </ModalDialog>
  );
}
