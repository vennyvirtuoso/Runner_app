"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ListOrdered,
  MapPin,
  PhoneCall,
  Plus,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/format";
import type { ShortlistStatus, SquadBundle } from "@/types/runner";
import type { AddShortlistInput } from "@/lib/repository";

interface ShortlistPanelProps {
  bundle: SquadBundle;
  onAddCompany: (input: AddShortlistInput) => Promise<void>;
  onUpdateStatus: (companyId: string, status: ShortlistStatus) => Promise<void>;
  onMoveRank: (companyId: string, direction: "up" | "down") => Promise<void>;
  onDelete: (companyId: string) => Promise<void>;
}

const STATUS_BADGE: Record<ShortlistStatus, string> = {
  WAITING: "border-zinc-700 bg-zinc-900 text-zinc-300",
  IN_PROGRESS: "border-rose-500/40 bg-rose-500/15 text-rose-200",
  COMPLETED: "border-sky-500/40 bg-sky-500/15 text-sky-200",
  OFFER: "border-emerald-500/50 bg-emerald-500/20 text-emerald-200",
  REJECTED: "border-zinc-800 bg-zinc-950 text-zinc-500 line-through",
};

export function ShortlistPanel({
  bundle,
  onAddCompany,
  onUpdateStatus,
  onMoveRank,
  onDelete,
}: ShortlistPanelProps) {
  const isCandidate = bundle.myRole === "CANDIDATE";
  const [adding, setAdding] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [slotLabel, setSlotLabel] = useState("Day 1 · Slot 1");
  const [defaultVenue, setDefaultVenue] = useState("");
  const [pocPhone, setPocPhone] = useState("");
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) return;
    setSaving(true);
    try {
      await onAddCompany({
        squadId: bundle.squad.id,
        companyName,
        slotLabel,
        defaultVenue,
        pocPhone,
      });
      setCompanyName("");
      setDefaultVenue("");
      setPocPhone("");
      setAdding(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-zinc-300">
            <ListOrdered className="h-4 w-4 text-indigo-400" />
            Priority Shortlist
          </h3>
          <p className="mt-0.5 text-xs text-zinc-400">
            Ranked #1 to #{Math.max(1, bundle.shortlist.length)}. Incoming calls
            auto-sort by this preference order so runners know which clash wins.
          </p>
        </div>

        {isCandidate && (
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-400"
          >
            <Plus className="h-3.5 w-3.5" />
            {adding ? "Cancel" : "Add Company"}
          </button>
        )}
      </div>

      {isCandidate && adding && (
        <form
          onSubmit={handleAdd}
          className="space-y-3 rounded-2xl border border-indigo-500/40 bg-zinc-900 p-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sl-name"
                className="mb-1 block text-xs font-medium text-zinc-300"
              >
                Company Name *
              </label>
              <input
                id="sl-name"
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. Jane Street, Quadeye"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="sl-slot"
                className="mb-1 block text-xs font-medium text-zinc-300"
              >
                Day / Slot
              </label>
              <select
                id="sl-slot"
                value={slotLabel}
                onChange={(e) => setSlotLabel(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
              >
                <option value="Day 1 · Slot 1">Day 1 · Slot 1</option>
                <option value="Day 1 · Slot 2">Day 1 · Slot 2</option>
                <option value="Day 2 · Slot 1">Day 2 · Slot 1</option>
                <option value="Day 2 · Slot 2">Day 2 · Slot 2</option>
                <option value="Day 3+">Day 3+</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sl-venue"
                className="mb-1 block text-xs font-medium text-zinc-300"
              >
                Default Room / Venue
              </label>
              <input
                id="sl-venue"
                type="text"
                value={defaultVenue}
                onChange={(e) => setDefaultVenue(e.target.value)}
                placeholder="e.g. LHC 204 / Nalanda 302"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="sl-poc"
                className="mb-1 block text-xs font-medium text-zinc-300"
              >
                POC Phone (optional)
              </label>
              <input
                id="sl-poc"
                type="tel"
                value={pocPhone}
                onChange={(e) => setPocPhone(e.target.value)}
                placeholder="+91 98..."
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-indigo-500 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-400 disabled:opacity-60"
          >
            {saving ? "Adding..." : "Save to Priority Shortlist"}
          </button>
        </form>
      )}

      {bundle.shortlist.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 px-5 py-8 text-center">
          <p className="text-sm font-medium text-zinc-300">
            No shortlisted companies added yet.
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Add your Day 1 / Day 2 companies in preference order so runners can
            prioritize clashes automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {bundle.shortlist.map((company, idx) => (
            <div
              key={company.id}
              className="flex items-start justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-3.5"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 font-mono text-xs font-bold text-indigo-200">
                  #{company.priorityRank}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-bold text-zinc-100">
                      {company.companyName}
                    </h4>
                    <span className="rounded-md bg-zinc-950 px-1.5 py-0.5 text-[10px] text-zinc-400">
                      {company.slotLabel}
                    </span>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-zinc-400">
                    {company.defaultVenue && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {company.defaultVenue}
                      </span>
                    )}
                    {company.pocPhone && (
                      <a
                        href={`tel:${company.pocPhone}`}
                        className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                      >
                        <PhoneCall className="h-3 w-3" />
                        {company.pocPhone}
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-end gap-2">
                {isCandidate ? (
                  <>
                    <select
                      aria-label={`Status for ${company.companyName}`}
                      value={company.status}
                      onChange={(e) =>
                        onUpdateStatus(
                          company.id,
                          e.target.value as ShortlistStatus
                        )
                      }
                      className={cn(
                        "rounded-lg border px-2 py-1 text-[11px] font-semibold focus:outline-none",
                        STATUS_BADGE[company.status]
                      )}
                    >
                      <option value="WAITING">Waiting</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="COMPLETED">Completed</option>
                      <option value="OFFER">Offer!</option>
                      <option value="REJECTED">Dropped</option>
                    </select>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onMoveRank(company.id, "up")}
                        aria-label="Move priority up"
                        className="rounded-lg border border-zinc-800 bg-zinc-950 p-1 text-zinc-400 hover:text-zinc-100 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === bundle.shortlist.length - 1}
                        onClick={() => onMoveRank(company.id, "down")}
                        aria-label="Move priority down"
                        className="rounded-lg border border-zinc-800 bg-zinc-950 p-1 text-zinc-400 hover:text-zinc-100 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(company.id)}
                        aria-label="Remove company"
                        className="rounded-lg border border-zinc-800 bg-zinc-950 p-1 text-zinc-500 hover:border-rose-500/40 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </>
                ) : (
                  <span
                    className={cn(
                      "rounded-lg border px-2 py-1 text-[11px] font-semibold",
                      STATUS_BADGE[company.status]
                    )}
                  >
                    {company.status.replace("_", " ")}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
