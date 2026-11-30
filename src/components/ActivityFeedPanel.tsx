"use client";

import { useState } from "react";
import { Activity, Bell, MessageSquare, Radio, Send } from "lucide-react";
import { formatRelativeTime, formatTimeShort } from "@/lib/format";
import type { SquadBundle } from "@/types/runner";

interface ActivityFeedPanelProps {
  bundle: SquadBundle;
  nowMs: number;
  onPostPing: (message: string) => Promise<void>;
}

const QUICK_PINGS = [
  "Outside interview room with water & folder",
  "Holding your phone — zero missed calls so far",
  "Coming down in 2 mins",
  "Need extra resume printouts",
];

export function ActivityFeedPanel({
  bundle,
  nowMs,
  onPostPing,
}: ActivityFeedPanelProps) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const sendMessage = async (msg: string) => {
    if (!msg.trim()) return;
    setSending(true);
    try {
      await onPostPing(msg.trim());
      setText("");
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="space-y-4">
      <div>
        <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-zinc-300">
          <Activity className="h-4 w-4 text-emerald-400" />
          Live Timeline &amp; Quick Pings
        </h3>
        <p className="mt-0.5 text-xs text-zinc-400">
          Every status flip, logged call, and short runner ping in chronological
          order.
        </p>
      </div>

      {/* Quick Ping Composer */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-3.5">
        <div className="mb-2.5 flex flex-wrap gap-1.5">
          {QUICK_PINGS.map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={sending}
              onClick={() => sendMessage(chip)}
              className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[11px] text-zinc-300 transition hover:border-emerald-500/50 hover:text-emerald-200"
            >
              {chip}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(text);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Send a quick ping to the War Room..."
            className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            aria-label="Send ping"
            className="inline-flex items-center justify-center rounded-xl bg-emerald-500 px-3.5 py-2 text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>

      {/* Feed Items */}
      <div className="space-y-2">
        {bundle.activityFeed.map((item) => {
          const Icon =
            item.type === "STATUS_CHANGE"
              ? Radio
              : item.type === "CALL_LOG"
              ? Bell
              : MessageSquare;
          const badgeColor =
            item.type === "STATUS_CHANGE"
              ? "text-rose-300 bg-rose-500/15 border-rose-500/30"
              : item.type === "CALL_LOG"
              ? "text-amber-300 bg-amber-500/15 border-amber-500/30"
              : "text-emerald-300 bg-emerald-500/15 border-emerald-500/30";

          return (
            <div
              key={item.id}
              className="flex items-start gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-900/60 px-3.5 py-3"
            >
              <div
                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${badgeColor}`}
              >
                <Icon className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-zinc-200">
                    {item.actorName}
                  </span>
                  <span
                    className="font-mono text-[11px] text-zinc-500"
                    title={formatTimeShort(item.createdAt)}
                  >
                    {formatRelativeTime(item.createdAt, nowMs)}
                  </span>
                </div>
                <p className="mt-0.5 text-sm text-zinc-300">{item.content}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
