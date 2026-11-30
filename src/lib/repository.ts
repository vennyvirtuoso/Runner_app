import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { generateInviteCode } from "@/lib/format";
import type {
  ActivityItem,
  CallLog,
  CallState,
  CallUrgency,
  CandidateStatus,
  PendingRunner,
  ShortlistCompany,
  ShortlistStatus,
  Squad,
  SquadBundle,
  SquadMember,
  UserProfile,
} from "@/types/runner";

export interface UpdateStatusInput {
  squadId: string;
  status: CandidateStatus;
  currentCompany?: string;
  currentRound?: string;
  currentLocation?: string;
  statusNote?: string;
}

export interface CreateCallLogInput {
  squadId: string;
  companyName: string;
  roundName: string;
  venue: string;
  pocContact: string;
  urgency: CallUrgency;
  scheduledTime?: string;
  message: string;
  claimSelf?: boolean;
}

export interface AddShortlistInput {
  squadId: string;
  companyName: string;
  slotLabel: string;
  defaultVenue: string;
  pocPhone: string;
}

export interface RunnerRepository {
  mode: "supabase" | "demo";
  getCurrentUser(): Promise<UserProfile | null>;
  signInWithName(
    name: string,
    phone: string,
    hostelOrDept?: string,
    pin?: string
  ): Promise<UserProfile>;
  signInWithGoogle(): Promise<void>;
  switchDemoPersona?(userId: string): Promise<UserProfile>;
  getDemoPersonas?(): UserProfile[];
  signOut(): Promise<void>;
  listMySquads(userId: string): Promise<SquadBundle[]>;
  createSquad(user: UserProfile, title: string): Promise<string>;
  joinSquadByCode(user: UserProfile, code: string, runnerNote?: string): Promise<string>;
  addPendingRunner(
    squadId: string,
    name: string,
    phone: string,
    runnerNote?: string
  ): Promise<void>;
  removePendingRunner(pendingId: string): Promise<void>;
  removeMember(memberId: string): Promise<void>;
  updateRunnerNote(squadId: string, userId: string, note: string): Promise<void>;
  updateSquadStatus(user: UserProfile, input: UpdateStatusInput): Promise<void>;
  createCallLog(user: UserProfile, input: CreateCallLogInput): Promise<void>;
  claimCallLog(user: UserProfile, callId: string): Promise<void>;
  updateCallLogState(
    user: UserProfile,
    callId: string,
    state: CallState,
    updatedMessage?: string
  ): Promise<void>;
  markAllCallsSeen(squadId: string): Promise<void>;
  addShortlistCompany(input: AddShortlistInput): Promise<void>;
  updateShortlistStatus(companyId: string, status: ShortlistStatus): Promise<void>;
  moveShortlistRank(squadId: string, companyId: string, direction: "up" | "down"): Promise<void>;
  deleteShortlistCompany(companyId: string): Promise<void>;
  postQuickPing(user: UserProfile, squadId: string, message: string): Promise<void>;
  subscribe(userId: string, onChange: () => void): () => void;
  resetDemoData?(): void;
}

// =============================================================================
// LOCAL DEMO REPOSITORY (Instant zero-config mode + cross-tab real-time sync)
// =============================================================================

const DEMO_DB_KEY = "iit_runner_demo_db_v1";
const DEMO_USER_KEY = "iit_runner_demo_user_v1";
const DEMO_CHANNEL = "iit_runner_sync_v1";

interface DemoDatabase {
  users: UserProfile[];
  squads: Squad[];
  members: Array<{
    id: string;
    squadId: string;
    userId: string;
    role: "CANDIDATE" | "RUNNER";
    runnerNote: string;
    joinedAt: string;
  }>;
  pendingRunners: PendingRunner[];
  shortlist: ShortlistCompany[];
  callLogs: CallLog[];
  activityFeed: ActivityItem[];
}

function uid(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function createInitialDemoDb(): DemoDatabase {
  const now = Date.now();
  const minsAgo = (m: number) => new Date(now - m * 60_000).toISOString();

  const uVijendra: UserProfile = {
    id: "demo_vijendra",
    name: "Vijendra (You)",
    phone: "+91 98765 43210",
    hostelOrDept: "CSE · Hostel 5",
  };
  const uRahul: UserProfile = {
    id: "demo_rahul",
    name: "Rahul Sharma",
    phone: "+91 98201 11223",
    hostelOrDept: "EE · Wingie",
  };
  const uAnkit: UserProfile = {
    id: "demo_ankit",
    name: "Ankit Verma",
    phone: "+91 98112 33445",
    hostelOrDept: "ME · Hostel 5",
  };
  const uAarav: UserProfile = {
    id: "demo_aarav",
    name: "Aarav Mehta",
    phone: "+91 97654 99887",
    hostelOrDept: "MnC · Hostel 3",
  };

  return {
    users: [uVijendra, uRahul, uAnkit, uAarav],
    squads: [
      {
        id: "squad_vijendra",
        candidateId: uVijendra.id,
        title: "Vijendra's Placement War Room",
        inviteCode: "IIT-D101",
        status: "IN_INTERVIEW",
        currentCompany: "Google",
        currentRound: "R2",
        currentLocation: "LHC Room 204",
        statusNote: "DSA + System Design round",
        statusStartedAt: minsAgo(24),
        updatedAt: minsAgo(24),
      },
      {
        id: "squad_aarav",
        candidateId: uAarav.id,
        title: "Aarav's Placement War Room",
        inviteCode: "IIT-ARV9",
        status: "FREE",
        currentCompany: "",
        currentRound: "",
        currentLocation: "Nalanda Ground Floor",
        statusNote: "Waiting for Quantbox R2 call",
        statusStartedAt: minsAgo(9),
        updatedAt: minsAgo(9),
      },
    ],
    members: [
      {
        id: "mem_1",
        squadId: "squad_vijendra",
        userId: uVijendra.id,
        role: "CANDIDATE",
        runnerNote: "",
        joinedAt: minsAgo(180),
      },
      {
        id: "mem_2",
        squadId: "squad_vijendra",
        userId: uRahul.id,
        role: "RUNNER",
        runnerNote: "Holding Candidate's Phone · LHC Lobby",
        joinedAt: minsAgo(170),
      },
      {
        id: "mem_3",
        squadId: "squad_vijendra",
        userId: uAnkit.id,
        role: "RUNNER",
        runnerNote: "Outside Room 204 with water & folder",
        joinedAt: minsAgo(165),
      },
      {
        id: "mem_4",
        squadId: "squad_aarav",
        userId: uAarav.id,
        role: "CANDIDATE",
        runnerNote: "",
        joinedAt: minsAgo(150),
      },
      {
        id: "mem_5",
        squadId: "squad_aarav",
        userId: uVijendra.id,
        role: "RUNNER",
        runnerNote: "Slot 2 Backup Runner",
        joinedAt: minsAgo(140),
      },
    ],
    pendingRunners: [
      {
        id: "pend_1",
        squadId: "squad_vijendra",
        name: "Siddharth (Junior)",
        phone: "+91 99100 55443",
        runnerNote: "Backup for Nalanda Bldg",
        createdAt: minsAgo(120),
      },
    ],
    shortlist: [
      {
        id: "sl_1",
        squadId: "squad_vijendra",
        priorityRank: 1,
        companyName: "Jane Street",
        slotLabel: "Day 1 · Slot 1",
        defaultVenue: "Main Bldg 105",
        pocPhone: "+91 98100 10001",
        status: "WAITING",
      },
      {
        id: "sl_2",
        squadId: "squad_vijendra",
        priorityRank: 2,
        companyName: "Google",
        slotLabel: "Day 1 · Slot 1",
        defaultVenue: "LHC Room 204",
        pocPhone: "+91 98100 10002",
        status: "IN_PROGRESS",
      },
      {
        id: "sl_3",
        squadId: "squad_vijendra",
        priorityRank: 3,
        companyName: "Microsoft",
        slotLabel: "Day 1 · Slot 1",
        defaultVenue: "Nalanda 302",
        pocPhone: "+91 98100 10003",
        status: "WAITING",
      },
      {
        id: "sl_4",
        squadId: "squad_vijendra",
        priorityRank: 4,
        companyName: "Uber",
        slotLabel: "Day 1 · Slot 2",
        defaultVenue: "LHC Room 108",
        pocPhone: "+91 98100 10004",
        status: "WAITING",
      },
      {
        id: "sl_5",
        squadId: "squad_aarav",
        priorityRank: 1,
        companyName: "Quantbox",
        slotLabel: "Day 1 · Slot 1",
        defaultVenue: "Nalanda 201",
        pocPhone: "+91 98222 10009",
        status: "IN_PROGRESS",
      },
      {
        id: "sl_6",
        squadId: "squad_aarav",
        priorityRank: 2,
        companyName: "Graviton",
        slotLabel: "Day 1 · Slot 1",
        defaultVenue: "Main Bldg 210",
        pocPhone: "+91 98222 10010",
        status: "WAITING",
      },
    ],
    callLogs: [
      {
        id: "call_1",
        squadId: "squad_vijendra",
        createdBy: uRahul.id,
        createdByName: uRahul.name,
        claimedBy: uRahul.id,
        claimedByName: uRahul.name,
        companyName: "Jane Street",
        roundName: "R1",
        venue: "Main Bldg 105",
        pocContact: "+91 98100 10001",
        urgency: "IMMEDIATE",
        scheduledTime: "ASAP after Google",
        message:
          "POC called twice! Told them you're in Google R2. They kept you NEXT in queue — head straight to Main Bldg 105 as soon as you walk out.",
        state: "PENDING",
        createdDuringInterview: true,
        createdAt: minsAgo(8),
        updatedAt: minsAgo(8),
        seenAt: null,
      },
      {
        id: "call_2",
        squadId: "squad_vijendra",
        createdBy: uAnkit.id,
        createdByName: uAnkit.name,
        claimedBy: uAnkit.id,
        claimedByName: uAnkit.name,
        companyName: "Microsoft",
        roundName: "R1",
        venue: "Nalanda 302",
        pocContact: "+91 98100 10003",
        urgency: "SCHEDULED",
        scheduledTime: "In ~25 mins",
        message:
          "Requested 25 min buffer from Microsoft POC — they agreed and shifted your slot after 2 candidates.",
        state: "PENDING",
        createdDuringInterview: true,
        createdAt: minsAgo(14),
        updatedAt: minsAgo(14),
        seenAt: null,
      },
    ],
    activityFeed: [
      {
        id: "act_1",
        squadId: "squad_vijendra",
        actorId: uVijendra.id,
        actorName: uVijendra.name,
        type: "STATUS_CHANGE",
        content: "Entered IN INTERVIEW · Google (R2) at LHC Room 204",
        createdAt: minsAgo(24),
      },
      {
        id: "act_2",
        squadId: "squad_vijendra",
        actorId: uAnkit.id,
        actorName: uAnkit.name,
        type: "CALL_LOG",
        content: "Logged SCHEDULED call from Microsoft R1 (Nalanda 302)",
        createdAt: minsAgo(14),
      },
      {
        id: "act_3",
        squadId: "squad_vijendra",
        actorId: uRahul.id,
        actorName: uRahul.name,
        type: "CALL_LOG",
        content: "Logged IMMEDIATE call from Jane Street R1 (Main Bldg 105)",
        createdAt: minsAgo(8),
      },
      {
        id: "act_4",
        squadId: "squad_vijendra",
        actorId: uAnkit.id,
        actorName: uAnkit.name,
        type: "PING",
        content: "Waiting right outside LHC 204 with water bottle & extra resumes.",
        createdAt: minsAgo(4),
      },
    ],
  };
}

class LocalDemoRepository implements RunnerRepository {
  mode: "demo" = "demo";

  private readDb(): DemoDatabase {
    if (typeof window === "undefined") return createInitialDemoDb();
    const raw = window.localStorage.getItem(DEMO_DB_KEY);
    if (!raw) {
      const initial = createInitialDemoDb();
      window.localStorage.setItem(DEMO_DB_KEY, JSON.stringify(initial));
      return initial;
    }
    try {
      return JSON.parse(raw) as DemoDatabase;
    } catch {
      const initial = createInitialDemoDb();
      window.localStorage.setItem(DEMO_DB_KEY, JSON.stringify(initial));
      return initial;
    }
  }

  private writeDb(db: DemoDatabase): void {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(DEMO_DB_KEY, JSON.stringify(db));
    if ("BroadcastChannel" in window) {
      const ch = new BroadcastChannel(DEMO_CHANNEL);
      ch.postMessage({ type: "UPDATED", at: Date.now() });
      ch.close();
    }
    window.dispatchEvent(new CustomEvent("iit-runner-local-update"));
  }

  resetDemoData(): void {
    if (typeof window === "undefined") return;
    const fresh = createInitialDemoDb();
    this.writeDb(fresh);
    window.localStorage.setItem(DEMO_USER_KEY, fresh.users[0].id);
  }

  getDemoPersonas(): UserProfile[] {
    return this.readDb().users;
  }

  async getCurrentUser(): Promise<UserProfile | null> {
    if (typeof window === "undefined") return null;
    const db = this.readDb();
    const userId = window.localStorage.getItem(DEMO_USER_KEY);
    if (!userId) return null;
    return db.users.find((u) => u.id === userId) ?? null;
  }

  async switchDemoPersona(userId: string): Promise<UserProfile> {
    const db = this.readDb();
    const found = db.users.find((u) => u.id === userId);
    if (!found) throw new Error("Demo user not found");
    window.localStorage.setItem(DEMO_USER_KEY, found.id);
    window.dispatchEvent(new CustomEvent("iit-runner-local-update"));
    return found;
  }

  async signInWithName(
    name: string,
    phone: string,
    hostelOrDept = "",
    _pin = ""
  ): Promise<UserProfile> {
    void _pin;
    const db = this.readDb();
    const trimmed = name.trim();
    const existing = db.users.find(
      (u) => u.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) {
      existing.phone = phone.trim() || existing.phone;
      existing.hostelOrDept = hostelOrDept.trim() || existing.hostelOrDept;
      this.writeDb(db);
      window.localStorage.setItem(DEMO_USER_KEY, existing.id);
      return existing;
    }
    const created: UserProfile = {
      id: uid("usr"),
      name: trimmed,
      phone: phone.trim(),
      hostelOrDept: hostelOrDept.trim(),
    };
    db.users.push(created);
    this.writeDb(db);
    window.localStorage.setItem(DEMO_USER_KEY, created.id);
    return created;
  }

  async signInWithGoogle(): Promise<void> {
    throw new Error(
      "Google OAuth requires Supabase credentials in .env.local. Use Quick Sign-In or a Demo Persona below."
    );
  }

  async signOut(): Promise<void> {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(DEMO_USER_KEY);
      window.dispatchEvent(new CustomEvent("iit-runner-local-update"));
    }
  }

  async listMySquads(userId: string): Promise<SquadBundle[]> {
    const db = this.readDb();
    const myMemberships = db.members.filter((m) => m.userId === userId);

    return myMemberships
      .map((membership) => {
        const squad = db.squads.find((s) => s.id === membership.squadId);
        if (!squad) return null;

        const members: SquadMember[] = db.members
          .filter((m) => m.squadId === squad.id)
          .map((m) => ({
            ...m,
            profile: db.users.find((u) => u.id === m.userId) ?? {
              id: m.userId,
              name: "Student",
              phone: "",
            },
          }));

        const pendingRunners = db.pendingRunners.filter(
          (p) => p.squadId === squad.id
        );

        const shortlist = db.shortlist
          .filter((s) => s.squadId === squad.id)
          .sort((a, b) => a.priorityRank - b.priorityRank);

        const callLogs = db.callLogs
          .filter((c) => c.squadId === squad.id)
          .sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );

        const activityFeed = db.activityFeed
          .filter((a) => a.squadId === squad.id)
          .sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );

        return {
          squad,
          myRole: membership.role,
          members,
          pendingRunners,
          shortlist,
          callLogs,
          activityFeed,
        } satisfies SquadBundle;
      })
      .filter((b): b is SquadBundle => Boolean(b))
      .sort((a, b) => (a.myRole === "CANDIDATE" ? -1 : b.myRole === "CANDIDATE" ? 1 : 0));
  }

  async createSquad(user: UserProfile, title: string): Promise<string> {
    const db = this.readDb();
    const now = new Date().toISOString();
    const squadId = uid("squad");
    const squad: Squad = {
      id: squadId,
      candidateId: user.id,
      title: title.trim() || `${user.name}'s War Room`,
      inviteCode: generateInviteCode(),
      status: "FREE",
      currentCompany: "",
      currentRound: "",
      currentLocation: "",
      statusNote: "Ready for interviews",
      statusStartedAt: now,
      updatedAt: now,
    };
    db.squads.push(squad);
    db.members.push({
      id: uid("mem"),
      squadId,
      userId: user.id,
      role: "CANDIDATE",
      runnerNote: "",
      joinedAt: now,
    });
    db.activityFeed.unshift({
      id: uid("act"),
      squadId,
      actorId: user.id,
      actorName: user.name,
      type: "STATUS_CHANGE",
      content: `Created War Room (Code: ${squad.inviteCode})`,
      createdAt: now,
    });
    this.writeDb(db);
    return squadId;
  }

  async joinSquadByCode(
    user: UserProfile,
    code: string,
    runnerNote = ""
  ): Promise<string> {
    const db = this.readDb();
    const normalized = code.trim().toUpperCase();
    const squad = db.squads.find(
      (s) => s.inviteCode.toUpperCase() === normalized
    );
    if (!squad) {
      throw new Error(`No War Room found with code "${normalized}".`);
    }
    const now = new Date().toISOString();
    const existing = db.members.find(
      (m) => m.squadId === squad.id && m.userId === user.id
    );
    if (existing) {
      if (runnerNote.trim()) existing.runnerNote = runnerNote.trim();
    } else {
      db.members.push({
        id: uid("mem"),
        squadId: squad.id,
        userId: user.id,
        role: "RUNNER",
        runnerNote: runnerNote.trim() || "Runner Online",
        joinedAt: now,
      });
      // Remove from pending runners if same name existed
      db.pendingRunners = db.pendingRunners.filter(
        (p) =>
          !(
            p.squadId === squad.id &&
            p.name.trim().toLowerCase() === user.name.trim().toLowerCase()
          )
      );
      db.activityFeed.unshift({
        id: uid("act"),
        squadId: squad.id,
        actorId: user.id,
        actorName: user.name,
        type: "PING",
        content: `Joined as a Runner${runnerNote ? ` (${runnerNote.trim()})` : ""}`,
        createdAt: now,
      });
    }
    this.writeDb(db);
    return squad.id;
  }

  async addPendingRunner(
    squadId: string,
    name: string,
    phone: string,
    runnerNote = ""
  ): Promise<void> {
    const db = this.readDb();
    db.pendingRunners.push({
      id: uid("pend"),
      squadId,
      name: name.trim(),
      phone: phone.trim(),
      runnerNote: runnerNote.trim(),
      createdAt: new Date().toISOString(),
    });
    this.writeDb(db);
  }

  async removePendingRunner(pendingId: string): Promise<void> {
    const db = this.readDb();
    db.pendingRunners = db.pendingRunners.filter((p) => p.id !== pendingId);
    this.writeDb(db);
  }

  async removeMember(memberId: string): Promise<void> {
    const db = this.readDb();
    db.members = db.members.filter((m) => m.id !== memberId);
    this.writeDb(db);
  }

  async updateRunnerNote(
    squadId: string,
    userId: string,
    note: string
  ): Promise<void> {
    const db = this.readDb();
    const m = db.members.find((x) => x.squadId === squadId && x.userId === userId);
    if (m) {
      m.runnerNote = note.trim();
      this.writeDb(db);
    }
  }

  async updateSquadStatus(
    user: UserProfile,
    input: UpdateStatusInput
  ): Promise<void> {
    const db = this.readDb();
    const squad = db.squads.find((s) => s.id === input.squadId);
    if (!squad) return;

    const now = new Date().toISOString();
    const prevStatus = squad.status;
    const prevCompany = squad.currentCompany;
    const prevRound = squad.currentRound;

    squad.status = input.status;
    squad.currentCompany = input.currentCompany?.trim() ?? "";
    squad.currentRound = input.currentRound?.trim() ?? "";
    squad.currentLocation = input.currentLocation?.trim() ?? "";
    squad.statusNote = input.statusNote?.trim() ?? "";
    squad.statusStartedAt = now;
    squad.updatedAt = now;

    let summary = `Switched status to ${input.status.replace("_", " ")}`;
    if (input.status === "IN_INTERVIEW") {
      summary = `Entered IN INTERVIEW · ${squad.currentCompany || "Interview"}${
        squad.currentRound ? ` (${squad.currentRound})` : ""
      }${squad.currentLocation ? ` at ${squad.currentLocation}` : ""}`;
    } else if (prevStatus === "IN_INTERVIEW" && input.status === "FREE") {
      summary = `Walked OUT of ${prevCompany || "interview"}${
        prevRound ? ` (${prevRound})` : ""
      } — now FREE & AVAILABLE!`;
    } else if (input.status === "ON_THE_WAY") {
      summary = `Heading to ${squad.currentCompany || "next venue"}${
        squad.currentLocation ? ` (${squad.currentLocation})` : ""
      }`;
    } else if (input.status === "DONE") {
      summary = `Offer Locked / Placement Done! ${squad.currentCompany ? `(${squad.currentCompany})` : ""}`;
    }

    db.activityFeed.unshift({
      id: uid("act"),
      squadId: squad.id,
      actorId: user.id,
      actorName: user.name,
      type: "STATUS_CHANGE",
      content: summary,
      createdAt: now,
    });
    this.writeDb(db);
  }

  async createCallLog(
    user: UserProfile,
    input: CreateCallLogInput
  ): Promise<void> {
    const db = this.readDb();
    const squad = db.squads.find((s) => s.id === input.squadId);
    if (!squad) return;
    const now = new Date().toISOString();
    const call: CallLog = {
      id: uid("call"),
      squadId: input.squadId,
      createdBy: user.id,
      createdByName: user.name,
      claimedBy: input.claimSelf !== false ? user.id : null,
      claimedByName: input.claimSelf !== false ? user.name : null,
      companyName: input.companyName.trim(),
      roundName: input.roundName.trim() || "R1",
      venue: input.venue.trim(),
      pocContact: input.pocContact.trim(),
      urgency: input.urgency,
      scheduledTime: input.scheduledTime?.trim() ?? "",
      message: input.message.trim(),
      state: "PENDING",
      createdDuringInterview: squad.status === "IN_INTERVIEW",
      createdAt: now,
      updatedAt: now,
      seenAt: null,
    };
    db.callLogs.unshift(call);
    db.activityFeed.unshift({
      id: uid("act"),
      squadId: input.squadId,
      actorId: user.id,
      actorName: user.name,
      type: "CALL_LOG",
      content: `Logged ${call.urgency} call from ${call.companyName} ${call.roundName}${
        call.venue ? ` (${call.venue})` : ""
      }`,
      createdAt: now,
    });
    this.writeDb(db);
  }

  async claimCallLog(user: UserProfile, callId: string): Promise<void> {
    const db = this.readDb();
    const call = db.callLogs.find((c) => c.id === callId);
    if (!call) return;
    call.claimedBy = user.id;
    call.claimedByName = user.name;
    call.updatedAt = new Date().toISOString();
    this.writeDb(db);
  }

  async updateCallLogState(
    user: UserProfile,
    callId: string,
    state: CallState,
    updatedMessage?: string
  ): Promise<void> {
    const db = this.readDb();
    const call = db.callLogs.find((c) => c.id === callId);
    if (!call) return;
    const now = new Date().toISOString();
    call.state = state;
    call.updatedAt = now;
    if (updatedMessage !== undefined) {
      call.message = updatedMessage.trim();
    }
    if (state === "SEEN" || state === "HEADING_THERE" || state === "RESOLVED") {
      call.seenAt = call.seenAt ?? now;
    }

    if (state === "HEADING_THERE") {
      const squad = db.squads.find((s) => s.id === call.squadId);
      if (squad && squad.candidateId === user.id) {
        squad.status = "ON_THE_WAY";
        squad.currentCompany = call.companyName;
        squad.currentRound = call.roundName;
        squad.currentLocation = call.venue;
        squad.statusNote = `Responding to ${call.companyName} call`;
        squad.statusStartedAt = now;
        squad.updatedAt = now;
      }
      db.activityFeed.unshift({
        id: uid("act"),
        squadId: call.squadId,
        actorId: user.id,
        actorName: user.name,
        type: "STATUS_CHANGE",
        content: `Heading to ${call.companyName} ${call.roundName}${
          call.venue ? ` (${call.venue})` : ""
        }`,
        createdAt: now,
      });
    }
    this.writeDb(db);
  }

  async markAllCallsSeen(squadId: string): Promise<void> {
    const db = this.readDb();
    const now = new Date().toISOString();
    for (const c of db.callLogs) {
      if (c.squadId === squadId && c.state === "PENDING") {
        c.state = "SEEN";
        c.seenAt = now;
        c.updatedAt = now;
      }
    }
    this.writeDb(db);
  }

  async addShortlistCompany(input: AddShortlistInput): Promise<void> {
    const db = this.readDb();
    const existing = db.shortlist.filter((s) => s.squadId === input.squadId);
    const maxRank = existing.reduce((acc, s) => Math.max(acc, s.priorityRank), 0);
    db.shortlist.push({
      id: uid("sl"),
      squadId: input.squadId,
      priorityRank: maxRank + 1,
      companyName: input.companyName.trim(),
      slotLabel: input.slotLabel.trim() || "Day 1 · Slot 1",
      defaultVenue: input.defaultVenue.trim(),
      pocPhone: input.pocPhone.trim(),
      status: "WAITING",
    });
    this.writeDb(db);
  }

  async updateShortlistStatus(
    companyId: string,
    status: ShortlistStatus
  ): Promise<void> {
    const db = this.readDb();
    const item = db.shortlist.find((s) => s.id === companyId);
    if (item) {
      item.status = status;
      this.writeDb(db);
    }
  }

  async moveShortlistRank(
    squadId: string,
    companyId: string,
    direction: "up" | "down"
  ): Promise<void> {
    const db = this.readDb();
    const list = db.shortlist
      .filter((s) => s.squadId === squadId)
      .sort((a, b) => a.priorityRank - b.priorityRank);
    const idx = list.findIndex((s) => s.id === companyId);
    if (idx === -1) return;
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const temp = list[idx].priorityRank;
    list[idx].priorityRank = list[targetIdx].priorityRank;
    list[targetIdx].priorityRank = temp;
    this.writeDb(db);
  }

  async deleteShortlistCompany(companyId: string): Promise<void> {
    const db = this.readDb();
    db.shortlist = db.shortlist.filter((s) => s.id !== companyId);
    this.writeDb(db);
  }

  async postQuickPing(
    user: UserProfile,
    squadId: string,
    message: string
  ): Promise<void> {
    const db = this.readDb();
    db.activityFeed.unshift({
      id: uid("act"),
      squadId,
      actorId: user.id,
      actorName: user.name,
      type: "PING",
      content: message.trim(),
      createdAt: new Date().toISOString(),
    });
    this.writeDb(db);
  }

  subscribe(_userId: string, onChange: () => void): () => void {
    if (typeof window === "undefined") return () => {};
    const handleStorage = (e: StorageEvent) => {
      if (e.key === DEMO_DB_KEY || e.key === DEMO_USER_KEY) onChange();
    };
    const handleCustom = () => onChange();
    window.addEventListener("storage", handleStorage);
    window.addEventListener("iit-runner-local-update", handleCustom);

    let channel: BroadcastChannel | null = null;
    if ("BroadcastChannel" in window) {
      channel = new BroadcastChannel(DEMO_CHANNEL);
      channel.onmessage = () => onChange();
    }

    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("iit-runner-local-update", handleCustom);
      channel?.close();
    };
  }
}

// =============================================================================
// SUPABASE REPOSITORY (Production Vercel + Multi-Device Realtime Sync)
// =============================================================================

class SupabaseRepository implements RunnerRepository {
  mode: "supabase" = "supabase";

  private client() {
    const c = getSupabaseClient();
    if (!c) throw new Error("Supabase is not configured");
    return c;
  }

  async getCurrentUser(): Promise<UserProfile | null> {
    const supabase = this.client();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, name, phone, hostel_or_dept")
      .eq("id", user.id)
      .maybeSingle();

    if (profile) {
      return {
        id: profile.id,
        name: profile.name,
        phone: profile.phone ?? "",
        hostelOrDept: profile.hostel_or_dept ?? "",
      };
    }

    const fallbackName =
      (user.user_metadata?.full_name as string | undefined) ||
      (user.user_metadata?.name as string | undefined) ||
      user.email?.split("@")[0] ||
      "IIT Student";

    await supabase.from("profiles").upsert({
      id: user.id,
      name: fallbackName,
      phone: "",
      hostel_or_dept: "",
    });

    return {
      id: user.id,
      name: fallbackName,
      phone: "",
      hostelOrDept: "",
    };
  }

  async signInWithName(
    name: string,
    phone: string,
    hostelOrDept = "",
    pin = ""
  ): Promise<UserProfile> {
    const supabase = this.client();
    let {
      data: { user },
    } = await supabase.auth.getUser();

    const wasSignedOut = !user;

    if (!user) {
      const { data, error } = await supabase.auth.signInAnonymously({
        options: { data: { name: name.trim() } },
      });
      if (error || !data.user) {
        throw new Error(
          error?.message ||
            "Enable Anonymous Sign-In or Google OAuth in Supabase Auth settings."
        );
      }
      user = data.user;
    }

    const { data: claimed, error: rpcError } = await supabase.rpc(
      "claim_or_create_profile",
      {
        p_name: name.trim(),
        p_phone: phone.trim(),
        p_hostel_or_dept: hostelOrDept.trim(),
        p_pin: pin.trim(),
      }
    );

    if (!rpcError && Array.isArray(claimed) && claimed.length > 0) {
      const row = claimed[0] as {
        id: string;
        name: string;
        phone: string;
        hostel_or_dept: string;
      };
      return {
        id: row.id,
        name: row.name,
        phone: row.phone ?? "",
        hostelOrDept: row.hostel_or_dept ?? "",
      };
    }

    if (rpcError) {
      // Surface PIN mismatch errors immediately and clean up freshly-created anon session
      if (rpcError.message.toLowerCase().includes("pin")) {
        if (wasSignedOut) {
          await supabase.auth.signOut();
        }
        throw new Error(rpcError.message);
      }
      // If SQL migration hasn't been run yet, fall back to direct profile upsert
      const profileRow = {
        id: user.id,
        name: name.trim(),
        phone: phone.trim(),
        hostel_or_dept: hostelOrDept.trim(),
      };
      const { error: profileErr } = await supabase
        .from("profiles")
        .upsert(profileRow);
      if (profileErr) throw new Error(profileErr.message);

      return {
        id: user.id,
        name: profileRow.name,
        phone: profileRow.phone,
        hostelOrDept: profileRow.hostel_or_dept,
      };
    }

    return {
      id: user.id,
      name: name.trim(),
      phone: phone.trim(),
      hostelOrDept: hostelOrDept.trim(),
    };
  }

  async signInWithGoogle(): Promise<void> {
    const supabase = this.client();
    const redirectTo =
      typeof window !== "undefined" ? window.location.origin : undefined;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo },
    });
    if (error) throw new Error(error.message);
  }

  async signOut(): Promise<void> {
    await this.client().auth.signOut();
  }

  async listMySquads(userId: string): Promise<SquadBundle[]> {
    const supabase = this.client();
    const { data: memberships, error: memErr } = await supabase
      .from("squad_members")
      .select("squad_id, role")
      .eq("user_id", userId);

    if (memErr) throw new Error(memErr.message);
    if (!memberships || memberships.length === 0) return [];

    const squadIds = memberships.map((m) => m.squad_id as string);

    const [squadsRes, membersRes, pendingRes, shortlistRes, callsRes, feedRes] =
      await Promise.all([
        supabase.from("squads").select("*").in("id", squadIds),
        supabase
          .from("squad_members")
          .select("*, profiles(id, name, phone, hostel_or_dept)")
          .in("squad_id", squadIds),
        supabase
          .from("pending_runners")
          .select("*")
          .in("squad_id", squadIds)
          .order("created_at", { ascending: true }),
        supabase
          .from("shortlist_companies")
          .select("*")
          .in("squad_id", squadIds)
          .order("priority_rank", { ascending: true }),
        supabase
          .from("call_logs")
          .select("*")
          .in("squad_id", squadIds)
          .order("created_at", { ascending: false }),
        supabase
          .from("activity_feed")
          .select("*")
          .in("squad_id", squadIds)
          .order("created_at", { ascending: false })
          .limit(80),
      ]);

    const nameLookup = new Map<string, string>();
    for (const row of membersRes.data ?? []) {
      const p = row.profiles as { id: string; name: string } | null;
      if (p) nameLookup.set(p.id, p.name);
    }

    const bundles: SquadBundle[] = [];

    for (const s of squadsRes.data ?? []) {
      const myRole =
        (memberships.find((m) => m.squad_id === s.id)?.role as
          | "CANDIDATE"
          | "RUNNER") ?? "RUNNER";

      const members: SquadMember[] = (membersRes.data ?? [])
        .filter((m) => m.squad_id === s.id)
        .map((m) => {
          const p = m.profiles as {
            id: string;
            name: string;
            phone: string;
            hostel_or_dept: string;
          } | null;
          return {
            id: m.id,
            squadId: m.squad_id,
            userId: m.user_id,
            role: m.role,
            runnerNote: m.runner_note ?? "",
            joinedAt: m.joined_at,
            profile: {
              id: p?.id ?? m.user_id,
              name: p?.name ?? "Student",
              phone: p?.phone ?? "",
              hostelOrDept: p?.hostel_or_dept ?? "",
            },
          };
        });

      const pendingRunners: PendingRunner[] = (pendingRes.data ?? [])
        .filter((p) => p.squad_id === s.id)
        .map((p) => ({
          id: p.id,
          squadId: p.squad_id,
          name: p.name,
          phone: p.phone ?? "",
          runnerNote: p.runner_note ?? "",
          createdAt: p.created_at,
        }));

      const shortlist: ShortlistCompany[] = (shortlistRes.data ?? [])
        .filter((c) => c.squad_id === s.id)
        .map((c) => ({
          id: c.id,
          squadId: c.squad_id,
          priorityRank: c.priority_rank,
          companyName: c.company_name,
          slotLabel: c.slot_label ?? "Day 1 · Slot 1",
          defaultVenue: c.default_venue ?? "",
          pocPhone: c.poc_phone ?? "",
          status: c.status,
        }));

      const callLogs: CallLog[] = (callsRes.data ?? [])
        .filter((c) => c.squad_id === s.id)
        .map((c) => ({
          id: c.id,
          squadId: c.squad_id,
          createdBy: c.created_by,
          createdByName: nameLookup.get(c.created_by) ?? "Runner",
          claimedBy: c.claimed_by,
          claimedByName: c.claimed_by
            ? (nameLookup.get(c.claimed_by) ?? "Runner")
            : null,
          companyName: c.company_name,
          roundName: c.round_name ?? "R1",
          venue: c.venue ?? "",
          pocContact: c.poc_contact ?? "",
          urgency: c.urgency,
          scheduledTime: c.scheduled_time ?? "",
          message: c.message,
          state: c.state,
          createdDuringInterview: Boolean(c.created_during_interview),
          createdAt: c.created_at,
          updatedAt: c.updated_at,
          seenAt: c.seen_at,
        }));

      const activityFeed: ActivityItem[] = (feedRes.data ?? [])
        .filter((a) => a.squad_id === s.id)
        .map((a) => ({
          id: a.id,
          squadId: a.squad_id,
          actorId: a.actor_id,
          actorName: nameLookup.get(a.actor_id) ?? "Member",
          type: a.type,
          content: a.content,
          createdAt: a.created_at,
        }));

      bundles.push({
        squad: {
          id: s.id,
          candidateId: s.candidate_id,
          title: s.title,
          inviteCode: s.invite_code,
          status: s.status,
          currentCompany: s.current_company ?? "",
          currentRound: s.current_round ?? "",
          currentLocation: s.current_location ?? "",
          statusNote: s.status_note ?? "",
          statusStartedAt: s.status_started_at,
          updatedAt: s.updated_at,
        },
        myRole,
        members,
        pendingRunners,
        shortlist,
        callLogs,
        activityFeed,
      });
    }

    return bundles.sort((a, b) =>
      a.myRole === "CANDIDATE" ? -1 : b.myRole === "CANDIDATE" ? 1 : 0
    );
  }

  async createSquad(user: UserProfile, title: string): Promise<string> {
    const supabase = this.client();
    const inviteCode = generateInviteCode();
    const { data: squad, error } = await supabase
      .from("squads")
      .insert({
        candidate_id: user.id,
        title: title.trim() || `${user.name}'s War Room`,
        invite_code: inviteCode,
        status: "FREE",
        status_note: "Ready for interviews",
      })
      .select("id")
      .single();

    if (error || !squad) throw new Error(error?.message || "Failed to create squad");

    await supabase.from("squad_members").insert({
      squad_id: squad.id,
      user_id: user.id,
      role: "CANDIDATE",
      runner_note: "",
    });

    await supabase.from("activity_feed").insert({
      squad_id: squad.id,
      actor_id: user.id,
      type: "STATUS_CHANGE",
      content: `Created War Room (Code: ${inviteCode})`,
    });

    return squad.id;
  }

  async joinSquadByCode(
    user: UserProfile,
    code: string,
    runnerNote = ""
  ): Promise<string> {
    const supabase = this.client();
    const { data: squadId, error } = await supabase.rpc("join_squad_by_code", {
      p_invite_code: code.trim().toUpperCase(),
      p_runner_note: runnerNote.trim() || "Runner Online",
    });

    if (error || !squadId) {
      throw new Error(error?.message || "Invalid squad code");
    }

    await supabase.from("activity_feed").insert({
      squad_id: squadId,
      actor_id: user.id,
      type: "PING",
      content: `Joined as a Runner${runnerNote ? ` (${runnerNote.trim()})` : ""}`,
    });

    return squadId as string;
  }

  async addPendingRunner(
    squadId: string,
    name: string,
    phone: string,
    runnerNote = ""
  ): Promise<void> {
    const { error } = await this.client().from("pending_runners").insert({
      squad_id: squadId,
      name: name.trim(),
      phone: phone.trim(),
      runner_note: runnerNote.trim(),
    });
    if (error) throw new Error(error.message);
  }

  async removePendingRunner(pendingId: string): Promise<void> {
    const { error } = await this.client()
      .from("pending_runners")
      .delete()
      .eq("id", pendingId);
    if (error) throw new Error(error.message);
  }

  async removeMember(memberId: string): Promise<void> {
    const { error } = await this.client()
      .from("squad_members")
      .delete()
      .eq("id", memberId);
    if (error) throw new Error(error.message);
  }

  async updateRunnerNote(
    squadId: string,
    userId: string,
    note: string
  ): Promise<void> {
    const { error } = await this.client()
      .from("squad_members")
      .update({ runner_note: note.trim() })
      .eq("squad_id", squadId)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
  }

  async updateSquadStatus(
    user: UserProfile,
    input: UpdateStatusInput
  ): Promise<void> {
    const supabase = this.client();
    const now = new Date().toISOString();

    const { data: prev } = await supabase
      .from("squads")
      .select("status, current_company, current_round")
      .eq("id", input.squadId)
      .single();

    const { error } = await supabase
      .from("squads")
      .update({
        status: input.status,
        current_company: input.currentCompany?.trim() ?? "",
        current_round: input.currentRound?.trim() ?? "",
        current_location: input.currentLocation?.trim() ?? "",
        status_note: input.statusNote?.trim() ?? "",
        status_started_at: now,
        updated_at: now,
      })
      .eq("id", input.squadId);

    if (error) throw new Error(error.message);

    let summary = `Switched status to ${input.status.replace("_", " ")}`;
    if (input.status === "IN_INTERVIEW") {
      summary = `Entered IN INTERVIEW · ${input.currentCompany || "Interview"}${
        input.currentRound ? ` (${input.currentRound})` : ""
      }${input.currentLocation ? ` at ${input.currentLocation}` : ""}`;
    } else if (prev?.status === "IN_INTERVIEW" && input.status === "FREE") {
      summary = `Walked OUT of ${prev.current_company || "interview"}${
        prev.current_round ? ` (${prev.current_round})` : ""
      } — now FREE & AVAILABLE!`;
    } else if (input.status === "ON_THE_WAY") {
      summary = `Heading to ${input.currentCompany || "next venue"}${
        input.currentLocation ? ` (${input.currentLocation})` : ""
      }`;
    }

    await supabase.from("activity_feed").insert({
      squad_id: input.squadId,
      actor_id: user.id,
      type: "STATUS_CHANGE",
      content: summary,
    });
  }

  async createCallLog(
    user: UserProfile,
    input: CreateCallLogInput
  ): Promise<void> {
    const supabase = this.client();
    const { data: squad } = await supabase
      .from("squads")
      .select("status")
      .eq("id", input.squadId)
      .single();

    const { error } = await supabase.from("call_logs").insert({
      squad_id: input.squadId,
      created_by: user.id,
      claimed_by: input.claimSelf !== false ? user.id : null,
      company_name: input.companyName.trim(),
      round_name: input.roundName.trim() || "R1",
      venue: input.venue.trim(),
      poc_contact: input.pocContact.trim(),
      urgency: input.urgency,
      scheduled_time: input.scheduledTime?.trim() ?? "",
      message: input.message.trim(),
      state: "PENDING",
      created_during_interview: squad?.status === "IN_INTERVIEW",
    });

    if (error) throw new Error(error.message);

    await supabase.from("activity_feed").insert({
      squad_id: input.squadId,
      actor_id: user.id,
      type: "CALL_LOG",
      content: `Logged ${input.urgency} call from ${input.companyName.trim()} ${
        input.roundName.trim() || "R1"
      }${input.venue ? ` (${input.venue.trim()})` : ""}`,
    });
  }

  async claimCallLog(user: UserProfile, callId: string): Promise<void> {
    const { error } = await this.client()
      .from("call_logs")
      .update({ claimed_by: user.id, updated_at: new Date().toISOString() })
      .eq("id", callId);
    if (error) throw new Error(error.message);
  }

  async updateCallLogState(
    user: UserProfile,
    callId: string,
    state: CallState,
    updatedMessage?: string
  ): Promise<void> {
    const supabase = this.client();
    const now = new Date().toISOString();

    const { data: call } = await supabase
      .from("call_logs")
      .select("*")
      .eq("id", callId)
      .single();

    const payload: Record<string, unknown> = { state, updated_at: now };
    if (updatedMessage !== undefined) payload.message = updatedMessage.trim();
    if (state === "SEEN" || state === "HEADING_THERE" || state === "RESOLVED") {
      payload.seen_at = call?.seen_at ?? now;
    }

    const { error } = await supabase
      .from("call_logs")
      .update(payload)
      .eq("id", callId);
    if (error) throw new Error(error.message);

    if (state === "HEADING_THERE" && call) {
      await supabase
        .from("squads")
        .update({
          status: "ON_THE_WAY",
          current_company: call.company_name,
          current_round: call.round_name,
          current_location: call.venue,
          status_note: `Responding to ${call.company_name} call`,
          status_started_at: now,
          updated_at: now,
        })
        .eq("id", call.squad_id)
        .eq("candidate_id", user.id);

      await supabase.from("activity_feed").insert({
        squad_id: call.squad_id,
        actor_id: user.id,
        type: "STATUS_CHANGE",
        content: `Heading to ${call.company_name} ${call.round_name}${
          call.venue ? ` (${call.venue})` : ""
        }`,
      });
    }
  }

  async markAllCallsSeen(squadId: string): Promise<void> {
    const now = new Date().toISOString();
    await this.client()
      .from("call_logs")
      .update({ state: "SEEN", seen_at: now, updated_at: now })
      .eq("squad_id", squadId)
      .eq("state", "PENDING");
  }

  async addShortlistCompany(input: AddShortlistInput): Promise<void> {
    const supabase = this.client();
    const { data: rows } = await supabase
      .from("shortlist_companies")
      .select("priority_rank")
      .eq("squad_id", input.squadId)
      .order("priority_rank", { ascending: false })
      .limit(1);

    const nextRank = ((rows?.[0]?.priority_rank as number | undefined) ?? 0) + 1;
    const { error } = await supabase.from("shortlist_companies").insert({
      squad_id: input.squadId,
      priority_rank: nextRank,
      company_name: input.companyName.trim(),
      slot_label: input.slotLabel.trim() || "Day 1 · Slot 1",
      default_venue: input.defaultVenue.trim(),
      poc_phone: input.pocPhone.trim(),
      status: "WAITING",
    });
    if (error) throw new Error(error.message);
  }

  async updateShortlistStatus(
    companyId: string,
    status: ShortlistStatus
  ): Promise<void> {
    const { error } = await this.client()
      .from("shortlist_companies")
      .update({ status })
      .eq("id", companyId);
    if (error) throw new Error(error.message);
  }

  async moveShortlistRank(
    squadId: string,
    companyId: string,
    direction: "up" | "down"
  ): Promise<void> {
    const supabase = this.client();
    const { data: list } = await supabase
      .from("shortlist_companies")
      .select("id, priority_rank")
      .eq("squad_id", squadId)
      .order("priority_rank", { ascending: true });

    if (!list) return;
    const idx = list.findIndex((i) => i.id === companyId);
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (idx === -1 || targetIdx < 0 || targetIdx >= list.length) return;

    await Promise.all([
      supabase
        .from("shortlist_companies")
        .update({ priority_rank: list[targetIdx].priority_rank })
        .eq("id", list[idx].id),
      supabase
        .from("shortlist_companies")
        .update({ priority_rank: list[idx].priority_rank })
        .eq("id", list[targetIdx].id),
    ]);
  }

  async deleteShortlistCompany(companyId: string): Promise<void> {
    await this.client().from("shortlist_companies").delete().eq("id", companyId);
  }

  async postQuickPing(
    user: UserProfile,
    squadId: string,
    message: string
  ): Promise<void> {
    const { error } = await this.client().from("activity_feed").insert({
      squad_id: squadId,
      actor_id: user.id,
      type: "PING",
      content: message.trim(),
    });
    if (error) throw new Error(error.message);
  }

  subscribe(userId: string, onChange: () => void): () => void {
    const supabase = this.client();
    const channel = supabase
      .channel(`war-room-sync-${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "squads" },
        () => onChange()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "squad_members" },
        () => onChange()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "pending_runners" },
        () => onChange()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "shortlist_companies" },
        () => onChange()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "call_logs" },
        () => onChange()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "activity_feed" },
        () => onChange()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }
}

let repoInstance: RunnerRepository | null = null;

export function getRepository(): RunnerRepository {
  if (!repoInstance) {
    repoInstance = isSupabaseConfigured
      ? new SupabaseRepository()
      : new LocalDemoRepository();
  }
  return repoInstance;
}
