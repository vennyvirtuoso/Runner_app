"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Bell,
  ListOrdered,
  LogOut,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Users,
  Volume2,
  VolumeX,
  Wifi,
} from "lucide-react";
import { getRepository } from "@/lib/repository";
import { cn } from "@/lib/format";
import { AuthGate } from "@/components/AuthGate";
import { StatusHeroCard } from "@/components/StatusHeroCard";
import { CallCardList } from "@/components/CallCardList";
import { LogCallModal } from "@/components/LogCallModal";
import { StatusUpdateModal } from "@/components/StatusUpdateModal";
import { ShortlistPanel } from "@/components/ShortlistPanel";
import { RunnersPanel } from "@/components/RunnersPanel";
import { ActivityFeedPanel } from "@/components/ActivityFeedPanel";
import { CreateSquadModal, JoinSquadModal } from "@/components/SquadModals";
import {
  STATUS_META,
  type CandidateStatus,
  type SquadBundle,
  type UserProfile,
} from "@/types/runner";

type ActiveTab = "queue" | "shortlist" | "runners" | "timeline";

function playAlertTone() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(740, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(988, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.26);
    if ("vibrate" in navigator) {
      navigator.vibrate([120, 60, 120]);
    }
  } catch {
    // Ignore autoplay errors before user interaction
  }
}

export function WarRoomApp() {
  const repo = useMemo(() => getRepository(), []);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [booting, setBooting] = useState(true);
  const [squads, setSquads] = useState<SquadBundle[]>([]);
  const [selectedSquadId, setSelectedSquadId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("queue");
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // URL ?join=CODE&name=... invite params
  const [pendingJoinCode, setPendingJoinCode] = useState<string | null>(null);
  const [prefilledName, setPrefilledName] = useState("");

  // Modals
  const [logCallOpen, setLogCallOpen] = useState(false);
  const [statusModalTarget, setStatusModalTarget] =
    useState<CandidateStatus | null>(null);
  const [createSquadOpen, setCreateSquadOpen] = useState(false);
  const [joinSquadOpen, setJoinSquadOpen] = useState(false);

  // Demo personas (only populated in demo mode)
  const [demoPersonas, setDemoPersonas] = useState<UserProfile[]>([]);

  // Track previous state for audible runner/candidate alerts
  const prevSnapshotRef = useRef<
    Map<string, { status: CandidateStatus; pendingCount: number }>
  >(new Map());

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  // Tick elapsed timer every second
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Parse ?join=... invite link once on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const join = params.get("join");
    const name = params.get("name");
    if (join) setPendingJoinCode(join.trim().toUpperCase());
    if (name) setPrefilledName(name.trim());
  }, []);

  const refreshData = useCallback(
    async (activeUser: UserProfile) => {
      const list = await repo.listMySquads(activeUser.id);

      // Detect noteworthy transitions for sound/toast alerts
      const prevMap = prevSnapshotRef.current;
      if (prevMap.size > 0) {
        for (const b of list) {
          const prev = prevMap.get(b.squad.id);
          const pendingCount = b.callLogs.filter(
            (c) => c.state === "PENDING"
          ).length;
          if (prev) {
            if (
              b.myRole === "RUNNER" &&
              prev.status === "IN_INTERVIEW" &&
              b.squad.status === "FREE"
            ) {
              if (soundEnabled) playAlertTone();
              showToast(`${b.squad.title}: Candidate just walked OUT!`);
            } else if (pendingCount > prev.pendingCount) {
              if (soundEnabled) playAlertTone();
              showToast(`New incoming call logged in ${b.squad.title}`);
            }
          }
        }
      }

      const nextMap = new Map<
        string,
        { status: CandidateStatus; pendingCount: number }
      >();
      for (const b of list) {
        nextMap.set(b.squad.id, {
          status: b.squad.status,
          pendingCount: b.callLogs.filter((c) => c.state === "PENDING").length,
        });
      }
      prevSnapshotRef.current = nextMap;

      setSquads(list);
      setSelectedSquadId((curr) => {
        if (curr && list.some((s) => s.squad.id === curr)) return curr;
        return list[0]?.squad.id ?? null;
      });
      if (repo.getDemoPersonas) {
        setDemoPersonas(repo.getDemoPersonas());
      }
    },
    [repo, soundEnabled, showToast]
  );

  // Initial boot
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (repo.getDemoPersonas) {
          setDemoPersonas(repo.getDemoPersonas());
        }
        const current = await repo.getCurrentUser();
        if (!active) return;
        setUser(current);
        if (current) {
          await refreshData(current);
        }
      } finally {
        if (active) setBooting(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [repo, refreshData]);

  // Auto-join if user arrived via ?join=CODE invite link
  useEffect(() => {
    if (!user || !pendingJoinCode) return;
    let cancelled = false;
    (async () => {
      try {
        const joinedId = await repo.joinSquadByCode(
          user,
          pendingJoinCode,
          "Joined via invite link"
        );
        if (cancelled) return;
        setPendingJoinCode(null);
        if (typeof window !== "undefined") {
          window.history.replaceState({}, "", window.location.pathname);
        }
        await refreshData(user);
        setSelectedSquadId(joinedId);
        showToast(`Joined War Room (${pendingJoinCode}) as Runner!`);
      } catch (err) {
        if (!cancelled) {
          showToast(
            err instanceof Error ? err.message : "Could not join squad code"
          );
          setPendingJoinCode(null);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, pendingJoinCode, repo, refreshData, showToast]);

  // Live subscription + visibilitychange auto-resync (crucial on mobile unlock!)
  useEffect(() => {
    if (!user) return;
    const unsubscribe = repo.subscribe(user.id, () => {
      void refreshData(user);
    });
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void refreshData(user);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      unsubscribe();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [user, repo, refreshData]);

  const activeBundle = useMemo(
    () => squads.find((s) => s.squad.id === selectedSquadId) ?? squads[0] ?? null,
    [squads, selectedSquadId]
  );

  if (booting) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-zinc-950 text-zinc-400">
        <div className="flex items-center gap-2 text-sm">
          <Radio className="h-4 w-4 animate-pulse text-emerald-400" />
          Loading Relay War Room...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthGate
        mode={repo.mode}
        pendingJoinCode={pendingJoinCode}
        prefilledName={prefilledName}
        demoPersonas={demoPersonas}
        onSignInWithName={async (name, phone, dept, pin) => {
          const profile = await repo.signInWithName(name, phone, dept, pin);
          setUser(profile);
          await refreshData(profile);
        }}
        onSignInWithGoogle={async () => {
          await repo.signInWithGoogle();
        }}
        onSelectDemoPersona={
          repo.switchDemoPersona
            ? async (id) => {
                const profile = await repo.switchDemoPersona!(id);
                setUser(profile);
                prevSnapshotRef.current = new Map();
                await refreshData(profile);
              }
            : undefined
        }
      />
    );
  }

  const activePendingCount = activeBundle
    ? activeBundle.callLogs.filter((c) => c.state === "PENDING").length
    : 0;

  return (
    <div className="min-h-dvh bg-zinc-950 pb-24 text-zinc-100">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/90 bg-zinc-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
              <Radio className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold tracking-tight text-zinc-50">
                  Relay
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                  <Wifi className="h-2.5 w-2.5" />
                  {repo.mode === "supabase" ? "Live Sync" : "Local Demo"}
                </span>
              </div>
              <p className="text-[11px] text-zinc-400">{user.name}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              aria-label={soundEnabled ? "Mute alert chimes" : "Unmute alert chimes"}
              title={soundEnabled ? "Alerts On" : "Alerts Muted"}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-400 transition hover:text-zinc-100"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => refreshData(user)}
              aria-label="Sync now"
              title="Sync now"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-400 transition hover:text-zinc-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={async () => {
                await repo.signOut();
                setUser(null);
                setSquads([]);
                prevSnapshotRef.current = new Map();
              }}
              aria-label="Sign out"
              title="Sign out"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-400 transition hover:border-rose-500/40 hover:text-rose-300"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Demo Mode Persona Switcher Bar */}
        {repo.mode === "demo" && repo.switchDemoPersona && (
          <div className="border-t border-zinc-900 bg-zinc-900/60">
            <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-[11px]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-amber-300">
                  Demo Switch:
                </span>
                {demoPersonas.slice(0, 4).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={async () => {
                      const switched = await repo.switchDemoPersona!(p.id);
                      setUser(switched);
                      prevSnapshotRef.current = new Map();
                      await refreshData(switched);
                      showToast(`Viewing as ${switched.name}`);
                    }}
                    className={cn(
                      "rounded-md border px-2 py-0.5 transition",
                      p.id === user.id
                        ? "border-emerald-500/60 bg-emerald-500/20 font-semibold text-emerald-200"
                        : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                    )}
                  >
                    {p.name.split(" ")[0]}
                  </button>
                ))}
              </div>

              {repo.resetDemoData && (
                <button
                  type="button"
                  onClick={async () => {
                    repo.resetDemoData!();
                    const fresh = await repo.getCurrentUser();
                    setUser(fresh);
                    prevSnapshotRef.current = new Map();
                    if (fresh) await refreshData(fresh);
                    showToast("Reset demo scenario");
                  }}
                  className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-300"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset Demo
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-2xl space-y-5 px-4 pt-4">
        {/* Toast notification */}
        {toast && (
          <div
            role="status"
            className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-medium text-emerald-100 shadow-lg"
          >
            {toast}
          </div>
        )}

        {/* War Room Selector Pills (My War Room + Friends' War Rooms) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {squads.map((b) => {
            const selected = b.squad.id === activeBundle?.squad.id;
            const pending = b.callLogs.filter(
              (c) => c.state === "PENDING"
            ).length;
            const dot = STATUS_META[b.squad.status].dotClass;

            return (
              <button
                key={b.squad.id}
                type="button"
                onClick={() => setSelectedSquadId(b.squad.id)}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition",
                  selected
                    ? "border-zinc-500 bg-zinc-800 text-zinc-50 shadow"
                    : "border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                )}
              >
                <span className={cn("h-2 w-2 rounded-full", dot)} />
                <span>{b.squad.title.replace("'s Placement War Room", "")}</span>
                <span className="rounded bg-zinc-950/70 px-1.5 py-0.5 text-[10px] font-medium uppercase text-zinc-400">
                  {b.myRole === "CANDIDATE" ? "Mine" : "Runner"}
                </span>
                {pending > 0 && (
                  <span className="rounded-full bg-rose-500 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                    {pending}
                  </span>
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setCreateSquadOpen(true)}
            className="flex shrink-0 items-center gap-1 rounded-xl border border-dashed border-zinc-700 bg-zinc-900/40 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-emerald-500/60 hover:text-emerald-300"
          >
            <Plus className="h-3.5 w-3.5" />
            New Room
          </button>

          <button
            type="button"
            onClick={() => setJoinSquadOpen(true)}
            className="flex shrink-0 items-center gap-1 rounded-xl border border-dashed border-zinc-700 bg-zinc-900/40 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-indigo-500/60 hover:text-indigo-300"
          >
            <Users className="h-3.5 w-3.5" />
            Join Friend
          </button>
        </div>

        {/* Empty state if user has no War Rooms yet */}
        {!activeBundle ? (
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 text-center">
            <h2 className="text-lg font-bold text-zinc-50">
              Welcome to Relay, {user.name}!
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-zinc-400">
              Create your own Candidate War Room to add your runners and
              shortlist — or join a friend&apos;s War Room with their Squad Code
              to be their runner.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setCreateSquadOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-xs font-bold text-zinc-950 transition hover:bg-emerald-400"
              >
                <Plus className="h-4 w-4" />
                Create My War Room
              </button>
              <button
                type="button"
                onClick={() => setJoinSquadOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950 px-5 py-3 text-xs font-semibold text-zinc-100 transition hover:border-zinc-500"
              >
                <Users className="h-4 w-4" />
                Join Friend&apos;s Squad
              </button>
            </div>
          </section>
        ) : (
          <>
            {/* Hero Status Banner */}
            <StatusHeroCard
              bundle={activeBundle}
              currentUserId={user.id}
              nowMs={nowMs}
              onQuickFree={async () => {
                await repo.updateSquadStatus(user, {
                  squadId: activeBundle.squad.id,
                  status: "FREE",
                  currentLocation: activeBundle.squad.currentLocation,
                  statusNote: "Available for next interview",
                });
                await refreshData(user);
                showToast("Status set to FREE — runners alerted!");
              }}
              onOpenStatusModal={(target) => setStatusModalTarget(target)}
              onUpdateRunnerNote={async (note) => {
                await repo.updateRunnerNote(
                  activeBundle.squad.id,
                  user.id,
                  note
                );
                await refreshData(user);
                showToast("Updated your runner tag");
              }}
            />

            {/* Tab Views */}
            {activeTab === "queue" && (
              <CallCardList
                bundle={activeBundle}
                currentUserId={user.id}
                nowMs={nowMs}
                onClaimCall={async (callId) => {
                  await repo.claimCallLog(user, callId);
                  await refreshData(user);
                  showToast("Marked as handling this POC");
                }}
                onUpdateCallState={async (callId, state, msg) => {
                  await repo.updateCallLogState(user, callId, state, msg);
                  await refreshData(user);
                  if (state === "HEADING_THERE") {
                    showToast("Status updated to ON THE WAY!");
                  }
                }}
                onMarkAllSeen={async () => {
                  await repo.markAllCallsSeen(activeBundle.squad.id);
                  await refreshData(user);
                  showToast("All calls marked seen");
                }}
                onOpenLogCall={() => setLogCallOpen(true)}
              />
            )}

            {activeTab === "shortlist" && (
              <ShortlistPanel
                bundle={activeBundle}
                onAddCompany={async (input) => {
                  await repo.addShortlistCompany(input);
                  await refreshData(user);
                  showToast(`Added ${input.companyName} to shortlist`);
                }}
                onUpdateStatus={async (id, status) => {
                  await repo.updateShortlistStatus(id, status);
                  await refreshData(user);
                }}
                onMoveRank={async (id, dir) => {
                  await repo.moveShortlistRank(activeBundle.squad.id, id, dir);
                  await refreshData(user);
                }}
                onDelete={async (id) => {
                  await repo.deleteShortlistCompany(id);
                  await refreshData(user);
                }}
              />
            )}

            {activeTab === "runners" && (
              <RunnersPanel
                bundle={activeBundle}
                currentUserId={user.id}
                onAddPendingRunner={async (name, phone, note) => {
                  await repo.addPendingRunner(
                    activeBundle.squad.id,
                    name,
                    phone,
                    note
                  );
                  await refreshData(user);
                  showToast(`Added runner ${name}`);
                }}
                onRemovePendingRunner={async (pendingId) => {
                  await repo.removePendingRunner(pendingId);
                  await refreshData(user);
                }}
                onRemoveMember={async (memberId) => {
                  await repo.removeMember(memberId);
                  await refreshData(user);
                }}
              />
            )}

            {activeTab === "timeline" && (
              <ActivityFeedPanel
                bundle={activeBundle}
                nowMs={nowMs}
                onPostPing={async (message) => {
                  await repo.postQuickPing(user, activeBundle.squad.id, message);
                  await refreshData(user);
                }}
              />
            )}
          </>
        )}
      </main>

      {/* Bottom Sticky Mobile Navigation */}
      {activeBundle && (
        <nav
          aria-label="War Room sections"
          className="fixed bottom-0 left-0 right-0 z-30 border-t border-zinc-800 bg-zinc-950/95 backdrop-blur-md"
        >
          <div className="mx-auto grid max-w-2xl grid-cols-4 gap-1 px-2 py-2">
            {(
              [
                {
                  id: "queue",
                  label: "Calls",
                  icon: Bell,
                  badge: activePendingCount,
                },
                {
                  id: "shortlist",
                  label: "Shortlist",
                  icon: ListOrdered,
                  badge: activeBundle.shortlist.length,
                },
                {
                  id: "runners",
                  label: "Runners",
                  icon: Users,
                  badge:
                    activeBundle.members.filter((m) => m.role === "RUNNER")
                      .length + activeBundle.pendingRunners.length,
                },
                {
                  id: "timeline",
                  label: "Feed",
                  icon: Activity,
                  badge: 0,
                },
              ] as const
            ).map(({ id, label, icon: Icon, badge }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={cn(
                    "relative flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition",
                    isActive
                      ? "bg-zinc-900 text-emerald-300"
                      : "text-zinc-400 hover:text-zinc-200"
                  )}
                >
                  <div className="relative">
                    <Icon className="h-4 w-4" />
                    {id === "queue" && badge > 0 && (
                      <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 font-mono text-[9px] font-bold text-white">
                        {badge}
                      </span>
                    )}
                  </div>
                  <span>
                    {label}
                    {id !== "queue" && badge > 0 ? ` (${badge})` : ""}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Modals */}
      {activeBundle && (
        <>
          <LogCallModal
            open={logCallOpen}
            onClose={() => setLogCallOpen(false)}
            squadId={activeBundle.squad.id}
            shortlist={activeBundle.shortlist}
            onSubmit={async (input) => {
              await repo.createCallLog(user, input);
              await refreshData(user);
              setActiveTab("queue");
              showToast(`Logged call from ${input.companyName}`);
            }}
          />

          <StatusUpdateModal
            open={statusModalTarget !== null}
            onClose={() => setStatusModalTarget(null)}
            squadId={activeBundle.squad.id}
            targetStatus={statusModalTarget ?? "IN_INTERVIEW"}
            shortlist={activeBundle.shortlist}
            onSubmit={async (input) => {
              await repo.updateSquadStatus(user, input);
              await refreshData(user);
              showToast(`Broadcasted status: ${STATUS_META[input.status].label}`);
            }}
          />
        </>
      )}

      <CreateSquadModal
        open={createSquadOpen}
        onClose={() => setCreateSquadOpen(false)}
        defaultTitle={`${user.name.split(" ")[0]}'s Placement War Room`}
        onCreate={async (title) => {
          const newId = await repo.createSquad(user, title);
          await refreshData(user);
          setSelectedSquadId(newId);
          setActiveTab("runners");
          showToast("War Room created! Invite your runners now.");
        }}
      />

      <JoinSquadModal
        open={joinSquadOpen}
        onClose={() => setJoinSquadOpen(false)}
        onJoin={async (code, note) => {
          const joinedId = await repo.joinSquadByCode(user, code, note);
          await refreshData(user);
          setSelectedSquadId(joinedId);
          setActiveTab("queue");
          showToast("Joined friend's War Room as Runner!");
        }}
      />
    </div>
  );
}
