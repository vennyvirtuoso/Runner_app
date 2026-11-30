"use client";

import { useEffect, useState } from "react";
import { Plus, Users } from "lucide-react";
import { ModalDialog } from "@/components/ModalDialog";

interface CreateSquadModalProps {
  open: boolean;
  onClose: () => void;
  defaultTitle: string;
  onCreate: (title: string) => Promise<void>;
}

export function CreateSquadModal({
  open,
  onClose,
  defaultTitle,
  onCreate,
}: CreateSquadModalProps) {
  const [title, setTitle] = useState(defaultTitle);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setTitle(defaultTitle);
  }, [open, defaultTitle]);

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Create Your Candidate War Room"
      subtitle="You'll get a unique Squad Code & WhatsApp invite link for your runners."
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          try {
            await onCreate(title);
            onClose();
          } finally {
            setSaving(false);
          }
        }}
        className="space-y-4"
      >
        <div>
          <label
            htmlFor="create-squad-title"
            className="mb-1.5 block text-xs font-medium text-zinc-300"
          >
            War Room Name
          </label>
          <input
            id="create-squad-title"
            type="text"
            required
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Vijendra's Day 1 War Room"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 text-sm font-bold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          {saving ? "Creating..." : "Create War Room"}
        </button>
      </form>
    </ModalDialog>
  );
}

interface JoinSquadModalProps {
  open: boolean;
  onClose: () => void;
  initialCode?: string;
  onJoin: (code: string, runnerNote: string) => Promise<void>;
}

export function JoinSquadModal({
  open,
  onClose,
  initialCode = "",
  onJoin,
}: JoinSquadModalProps) {
  const [code, setCode] = useState(initialCode);
  const [runnerNote, setRunnerNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setCode(initialCode);
      setError(null);
    }
  }, [open, initialCode]);

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Join Friend's War Room as Runner"
      subtitle="Enter the 6-character Squad Code shared by your friend."
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!code.trim()) return;
          setSaving(true);
          setError(null);
          try {
            await onJoin(code, runnerNote);
            setRunnerNote("");
            onClose();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Could not join squad");
          } finally {
            setSaving(false);
          }
        }}
        className="space-y-4"
      >
        <div>
          <label
            htmlFor="join-squad-code"
            className="mb-1.5 block text-xs font-medium text-zinc-300"
          >
            Squad Invite Code *
          </label>
          <input
            id="join-squad-code"
            type="text"
            required
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. IIT-D101"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 font-mono text-base uppercase tracking-widest text-zinc-100 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="join-runner-note"
            className="mb-1.5 block text-xs font-medium text-zinc-300"
          >
            Your Role / Station (optional)
          </label>
          <input
            id="join-runner-note"
            type="text"
            value={runnerNote}
            onChange={(e) => setRunnerNote(e.target.value)}
            placeholder="e.g. Holding extra phone / At LHC"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        {error && (
          <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 text-sm font-bold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60"
        >
          <Users className="h-4 w-4" />
          {saving ? "Joining..." : "Join as Runner"}
        </button>
      </form>
    </ModalDialog>
  );
}
