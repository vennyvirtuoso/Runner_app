export type CandidateStatus =
  | "FREE"
  | "IN_INTERVIEW"
  | "ON_THE_WAY"
  | "BREAK"
  | "DONE";

export type SquadRole = "CANDIDATE" | "RUNNER";

export type ShortlistStatus =
  | "WAITING"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "OFFER"
  | "REJECTED";

export type CallUrgency = "IMMEDIATE" | "SCHEDULED" | "INFO";

export type CallState =
  | "PENDING"
  | "SEEN"
  | "HEADING_THERE"
  | "RESOLVED"
  | "DISMISSED";

export type ActivityType = "STATUS_CHANGE" | "CALL_LOG" | "PING";

export interface UserProfile {
  id: string;
  name: string;
  phone: string;
  hostelOrDept?: string;
}

export interface Squad {
  id: string;
  candidateId: string;
  title: string;
  inviteCode: string;
  status: CandidateStatus;
  currentCompany: string;
  currentRound: string;
  currentLocation: string;
  statusNote: string;
  statusStartedAt: string;
  updatedAt: string;
}

export interface SquadMember {
  id: string;
  squadId: string;
  userId: string;
  role: SquadRole;
  runnerNote: string;
  joinedAt: string;
  profile: UserProfile;
}

export interface ShortlistCompany {
  id: string;
  squadId: string;
  priorityRank: number;
  companyName: string;
  slotLabel: string;
  defaultVenue: string;
  pocPhone: string;
  status: ShortlistStatus;
}

export interface CallLog {
  id: string;
  squadId: string;
  createdBy: string;
  createdByName: string;
  claimedBy: string | null;
  claimedByName: string | null;
  companyName: string;
  roundName: string;
  venue: string;
  pocContact: string;
  urgency: CallUrgency;
  scheduledTime: string;
  message: string;
  state: CallState;
  createdDuringInterview: boolean;
  createdAt: string;
  updatedAt: string;
  seenAt: string | null;
}

export interface ActivityItem {
  id: string;
  squadId: string;
  actorId: string;
  actorName: string;
  type: ActivityType;
  content: string;
  createdAt: string;
}

export interface PendingRunner {
  id: string;
  squadId: string;
  name: string;
  phone: string;
  runnerNote: string;
  createdAt: string;
}

export interface SquadBundle {
  squad: Squad;
  myRole: SquadRole;
  members: SquadMember[];
  pendingRunners: PendingRunner[];
  shortlist: ShortlistCompany[];
  callLogs: CallLog[];
  activityFeed: ActivityItem[];
}

export const STATUS_META: Record<
  CandidateStatus,
  {
    label: string;
    shortLabel: string;
    runnerHint: string;
    badgeClass: string;
    cardClass: string;
    dotClass: string;
  }
> = {
  FREE: {
    label: "Free & Available",
    shortLabel: "Free",
    runnerHint: "Candidate is free — ready to take the next interview call.",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
    cardClass:
      "from-emerald-950/70 via-zinc-900 to-zinc-950 border-emerald-500/40",
    dotClass: "bg-emerald-400",
  },
  IN_INTERVIEW: {
    label: "In Interview",
    shortLabel: "In Interview",
    runnerHint:
      "Do NOT call candidate directly. Intercept POC calls & log Call Cards below.",
    badgeClass: "bg-rose-500/20 text-rose-200 border-rose-500/50",
    cardClass: "from-rose-950/80 via-zinc-900 to-zinc-950 border-rose-500/50",
    dotClass: "bg-rose-500",
  },
  ON_THE_WAY: {
    label: "On The Way",
    shortLabel: "Heading There",
    runnerHint: "Candidate is walking to the next venue right now.",
    badgeClass: "bg-amber-500/20 text-amber-200 border-amber-500/50",
    cardClass: "from-amber-950/70 via-zinc-900 to-zinc-950 border-amber-500/45",
    dotClass: "bg-amber-400",
  },
  BREAK: {
    label: "Short Break",
    shortLabel: "Break",
    runnerHint: "Candidate is taking a quick break / grabbing water.",
    badgeClass: "bg-sky-500/20 text-sky-200 border-sky-500/45",
    cardClass: "from-sky-950/70 via-zinc-900 to-zinc-950 border-sky-500/40",
    dotClass: "bg-sky-400",
  },
  DONE: {
    label: "Offer Locked / Done",
    shortLabel: "Done!",
    runnerHint: "Placement locked! Time to celebrate.",
    badgeClass: "bg-violet-500/20 text-violet-200 border-violet-500/50",
    cardClass:
      "from-violet-950/75 via-zinc-900 to-zinc-950 border-violet-500/45",
    dotClass: "bg-violet-400",
  },
};

export const RUNNER_QUICK_NOTES = [
  "Told POC: currently in another interview",
  "Requested 15 min buffer — POC agreed",
  "Put you next in queue — come right after!",
  "POC asking for ETA ASAP",
  "Shortlisted for next round!",
  "Need resume printouts / folder",
];

export const RUNNER_LOCATION_PRESETS = [
  "Holding Candidate's Phone",
  "At LHC / Lecture Hall",
  "At Nalanda / Main Bldg",
  "Outside Interview Room",
  "Coordinating with POC",
  "At Hostel / Printing",
];

export const ROUND_PRESETS = ["R1", "R2", "R3", "HR", "GD", "Final"];
