import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { CallLog, ShortlistCompany } from "@/types/runner";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatElapsed(isoStart: string, nowMs: number): string {
  const start = new Date(isoStart).getTime();
  const diffSec = Math.max(0, Math.floor((nowMs - start) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, "0")}m`;
  }
  if (mins > 0) {
    return `${mins}m ${String(secs).padStart(2, "0")}s`;
  }
  return `${secs}s`;
}

export function formatTimeShort(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function formatRelativeTime(iso: string, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 1000));
  if (diffSec < 45) return "just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return formatTimeShort(iso);
}

export function generateInviteCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `IIT-${suffix}`;
}

export function buildWhatsAppInviteUrl(
  candidateName: string,
  inviteCode: string,
  origin: string,
  runnerName?: string
): string {
  const joinUrl = `${origin}/?join=${encodeURIComponent(inviteCode)}${
    runnerName ? `&name=${encodeURIComponent(runnerName)}` : ""
  }`;
  const greeting = runnerName ? `Hey ${runnerName}!` : "Hey!";
  const text = `${greeting} Join my IIT Placement Runner War Room (${candidateName}) so we stay synced during interviews.\n\nSquad Code: ${inviteCode}\nDirect Link: ${joinUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

const URGENCY_WEIGHT: Record<CallLog["urgency"], number> = {
  IMMEDIATE: 0,
  SCHEDULED: 1,
  INFO: 2,
};

const STATE_WEIGHT: Record<CallLog["state"], number> = {
  PENDING: 0,
  SEEN: 1,
  HEADING_THERE: 1,
  RESOLVED: 2,
  DISMISSED: 3,
};

export function getCompanyPriorityRank(
  companyName: string,
  shortlist: ShortlistCompany[]
): number | null {
  const target = companyName.trim().toLowerCase();
  const match = shortlist.find(
    (c) => c.companyName.trim().toLowerCase() === target
  );
  return match ? match.priorityRank : null;
}

export function sortCallLogs(
  logs: CallLog[],
  shortlist: ShortlistCompany[]
): CallLog[] {
  return [...logs].sort((a, b) => {
    const stateDiff = STATE_WEIGHT[a.state] - STATE_WEIGHT[b.state];
    if (stateDiff !== 0) return stateDiff;

    const urgencyDiff = URGENCY_WEIGHT[a.urgency] - URGENCY_WEIGHT[b.urgency];
    if (urgencyDiff !== 0) return urgencyDiff;

    const rankA = getCompanyPriorityRank(a.companyName, shortlist) ?? 999;
    const rankB = getCompanyPriorityRank(b.companyName, shortlist) ?? 999;
    if (rankA !== rankB) return rankA - rankB;

    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}
