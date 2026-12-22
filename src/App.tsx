import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BellRing,
  Bookmark,
  Braces,
  Briefcase,
  CalendarCheck2,
  CheckCircle2,
  GraduationCap,
  Hammer,
  Info,
  RotateCcw,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { AboutLabDrawer } from './components/AboutLabDrawer';
import { CheatSheetDrawer } from './components/CheatSheetDrawer';
import { MissionWorkspace } from './components/MissionWorkspace';
import { PipelineVisualizer } from './components/PipelineVisualizer';
import { RankBadgeModal } from './components/RankBadgeModal';
import { RoadmapDrawer } from './components/RoadmapDrawer';
import { TopBar } from './components/TopBar';
import { MISSIONS, TRACK_META } from './data/missions';
import type { Mission, PipelineNodeDef, TrackId, UserProgress } from './types/hl7';
import {
  applyHintPenalty,
  completeDailyPager,
  completeMission,
  createDefaultProgress,
  formatLocalDateKey,
  loadProgress,
  recordAttempt,
  saveProgress,
  setDisplayName,
  toggleBookmarkMission,
  toggleRoadmapItem,
} from './utils/progress';
import { getRoadmapStats } from './utils/roadmap';
import { pickDailyIncident } from './utils/shareSummary';
import { playFeedbackSound } from './utils/sound';

const OVERVIEW_PIPELINE: PipelineNodeDef[] = [
  { id: 'reg', label: 'Registration ADT', sublabel: 'EPIC_ADT', role: 'source' },
  { id: 'engine', label: 'Interface Engine', sublabel: 'Mirth Connect', role: 'engine' },
  { id: 'ehr', label: 'EHR Core', sublabel: 'MPI / Chart', role: 'ehr' },
  { id: 'lab', label: 'Lab / RIS', sublabel: 'SUNQUEST_LIS', role: 'downstream' },
];

type TrackFilter = 'all' | TrackId | 'bookmarks';

export default function App() {
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [activeMissionId, setActiveMissionId] = useState<string | null>(null);
  const [isDailyPager, setIsDailyPager] = useState(false);
  const [lastPagerId, setLastPagerId] = useState<string | null>(null);
  const [pagerSessionKey, setPagerSessionKey] = useState(0);
  const [trackFilter, setTrackFilter] = useState<TrackFilter>('all');
  const [cheatSheetOpen, setCheatSheetOpen] = useState(false);
  const [roadmapOpen, setRoadmapOpen] = useState(false);
  const [rankCardOpen, setRankCardOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // Persist every progress change to localStorage
  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  // Allow Escape key to close drawers/modals
  useEffect(() => {
    if (!cheatSheetOpen && !rankCardOpen && !roadmapOpen && !aboutOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCheatSheetOpen(false);
        setRankCardOpen(false);
        setRoadmapOpen(false);
        setAboutOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cheatSheetOpen, rankCardOpen, roadmapOpen, aboutOpen]);

  const activeMission = useMemo(
    () => MISSIONS.find((m) => m.id === activeMissionId) ?? null,
    [activeMissionId]
  );

  const nextMission = useMemo(() => {
    if (!activeMission) return null;
    const idx = MISSIONS.findIndex((m) => m.id === activeMission.id);
    if (idx === -1) return null;
    return (
      MISSIONS[idx + 1] ??
      MISSIONS.find((m) => !progress.completedMissionIds.includes(m.id)) ??
      null
    );
  }, [activeMission, progress.completedMissionIds]);

  const recommendedMission = useMemo(
    () =>
      MISSIONS.find((m) => !progress.completedMissionIds.includes(m.id)) ?? MISSIONS[0],
    [progress.completedMissionIds]
  );

  const bookmarkedIds = progress.bookmarkedMissionIds ?? [];

  const visibleMissions = useMemo(
    () =>
      trackFilter === 'all'
        ? MISSIONS
        : trackFilter === 'bookmarks'
          ? MISSIONS.filter((m) => bookmarkedIds.includes(m.id))
          : MISSIONS.filter((m) => m.track === trackFilter),
    [trackFilter, bookmarkedIds]
  );

  const dailyPagerClearedToday = progress.dailyPagerDate === formatLocalDateKey();
  const roadmapStats = useMemo(
    () => getRoadmapStats(progress.roadmapCheckedIds ?? []),
    [progress.roadmapCheckedIds]
  );

  const handlePlaySound = (type: 'click' | 'ack' | 'nak' | 'hint' | 'levelup') => {
    playFeedbackSound(type, progress.soundEnabled);
  };

  const handleLaunchMission = (mission: Mission) => {
    handlePlaySound('click');
    setIsDailyPager(false);
    setActiveMissionId(mission.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLaunchDailyPager = () => {
    handlePlaySound('hint');
    const picked = pickDailyIncident(MISSIONS, lastPagerId);
    setLastPagerId(picked.id);
    setIsDailyPager(true);
    setPagerSessionKey((k) => k + 1);
    setActiveMissionId(picked.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleSound = () => {
    setProgress((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  };

  const handleUseHint = (mission: Mission) => {
    setProgress((prev) => applyHintPenalty(prev, mission.id, mission.hintCost));
  };

  const handleRecordAttempt = (isCorrect: boolean) => {
    setProgress((prev) => recordAttempt(prev, isCorrect));
  };

  const handleCompleteMission = (mission: Mission, elapsedSeconds: number) => {
    const withAttempt = recordAttempt(progress, true);
    const outcome = isDailyPager
      ? completeDailyPager(withAttempt, mission.id, elapsedSeconds)
      : completeMission(withAttempt, mission.id, mission.xpReward, elapsedSeconds);
    setProgress(outcome.next);
    return {
      awardedXp: outcome.awardedXp,
      leveledUp: outcome.leveledUp,
      isMilestoneStreak: outcome.isMilestoneStreak,
    };
  };

  const handleResetProgress = () => {
    const fresh = createDefaultProgress();
    setProgress({ ...fresh, soundEnabled: progress.soundEnabled });
    setConfirmReset(false);
    setActiveMissionId(null);
    setIsDailyPager(false);
  };

  const completedCount = progress.completedMissionIds.length;
  const totalCount = MISSIONS.length;

  return (
    <div className="min-h-screen bg-[#0B0F17] bg-command-grid text-slate-100">
      <TopBar
        progress={progress}
        onGoHome={() => {
          handlePlaySound('click');
          setActiveMissionId(null);
          setIsDailyPager(false);
        }}
        onToggleSound={handleToggleSound}
        onOpenCheatSheet={() => {
          handlePlaySound('click');
          setCheatSheetOpen(true);
        }}
        onOpenRoadmap={() => {
          handlePlaySound('click');
          setRoadmapOpen(true);
        }}
        onOpenRankCard={() => {
          handlePlaySound('click');
          setRankCardOpen(true);
        }}
      />

      <main className="pb-14">
        {activeMission ? (
          <MissionWorkspace
            key={isDailyPager ? `pager-${activeMission.id}-${pagerSessionKey}` : activeMission.id}
            mission={activeMission}
            nextMission={nextMission}
            progress={progress}
            isDailyPager={isDailyPager}
            onBack={() => {
              handlePlaySound('click');
              setActiveMissionId(null);
              setIsDailyPager(false);
            }}
            onNextMission={handleLaunchMission}
            onLaunchAnotherPager={handleLaunchDailyPager}
            onUseHint={handleUseHint}
            onRecordAttempt={handleRecordAttempt}
            onCompleteMission={handleCompleteMission}
            onToggleBookmark={(missionId) => {
              setProgress((prev) => toggleBookmarkMission(prev, missionId));
            }}
            onPlaySound={handlePlaySound}
          />
        ) : (
          <div className="mx-auto max-w-7xl space-y-5 px-4 pt-4 sm:px-6 sm:pt-5">
            {/* Compact Hero / Returning-User Command Header */}
            <section className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl space-y-1">
                <p className="text-xs font-medium text-cyan-400">
                  HIM to Clinical Interface Analyst · Hands-On Lab
                </p>
                <h1 className="text-balance text-2xl font-bold tracking-tight text-slate-100 sm:text-3xl">
                  Debug live HL7 feeds before you read a spec.
                </h1>
                <p className="text-xs leading-relaxed text-slate-400 sm:text-sm">
                  Fix broken ADT, ORM, ORU, and ACK messages, assemble pipe payloads, and map legacy fields to FHIR R4 JSON.
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                {/* Daily On-Call Pager 60s Challenge Button */}
                <button
                  type="button"
                  onClick={handleLaunchDailyPager}
                  className={`flex items-center gap-2 whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 sm:text-sm ${
                    dailyPagerClearedToday
                      ? 'border-emerald-500/45 bg-emerald-500/10 text-emerald-200 hover:border-emerald-400/70'
                      : 'border-amber-500/50 bg-amber-500/12 text-amber-200 hover:bg-amber-500/20'
                  }`}
                >
                  <BellRing
                    className={`h-4 w-4 ${
                      dailyPagerClearedToday ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span>
                    {dailyPagerClearedToday
                      ? 'On-Call Pager Cleared · Replay'
                      : 'On-Call Pager (60s)'}
                  </span>
                </button>

                {/* Primary CTA */}
                <button
                  type="button"
                  onClick={() => handleLaunchMission(recommendedMission)}
                  className="flex items-center gap-2 whitespace-nowrap rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 sm:text-sm"
                >
                  <span>
                    {completedCount === 0
                      ? 'Start First Mission'
                      : completedCount === totalCount
                        ? 'Replay Mission'
                        : 'Continue Next'}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </section>

            {/* Compact Animated Hospital Data Pipeline Visualizer */}
            <PipelineVisualizer
              nodes={OVERVIEW_PIPELINE}
              status="idle"
              packetLabel="ADT^A01"
              compact
              statusMessage="Click any mission or fire the 60s On-Call Pager to watch live ACK/NAK routing"
            />

            {/* Compact 16-Week Cert Track Progress Banner */}
            <button
              type="button"
              onClick={() => {
                handlePlaySound('click');
                setRoadmapOpen(true);
              }}
              aria-label="Open 16-Week Certification Roadmap"
              className="group flex w-full flex-col gap-2 rounded-xl border border-slate-800/90 bg-[#0F1623]/90 px-4 py-2.5 text-left transition-colors hover:border-cyan-500/45 hover:bg-[#121B2B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-slate-100">
                  <CalendarCheck2 className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                  16-Week Cert Track
                </span>
                <span className="rounded border border-cyan-500/35 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-cyan-300">
                  {roadmapStats.allComplete
                    ? 'All Sprints Complete'
                    : `Current: Sprint ${roadmapStats.currentSprint.number} · ${roadmapStats.currentSprint.weeks}`}
                </span>
                <span className="hidden text-slate-400 md:inline">
                  {roadmapStats.currentSprint.title}
                </span>
              </div>

              <div className="flex items-center gap-3 sm:shrink-0">
                <div className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      roadmapStats.allComplete ? 'bg-emerald-400' : 'bg-cyan-400'
                    }`}
                    style={{ width: `${roadmapStats.overallPct}%` }}
                  />
                </div>
                <span className="font-mono text-xs font-semibold text-slate-200 tabular-nums">
                  {roadmapStats.overallPct}%
                </span>
                <span className="text-[11px] font-medium text-cyan-400 group-hover:translate-x-0.5 transition-transform">
                  Open
                </span>
              </div>
            </button>

            {/* 3 Core Track Mode Selector */}
            <section aria-label="Training tracks" className="space-y-3">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                  <h2 className="text-base font-semibold text-slate-100">Choose a Track</h2>
                  <p className="text-xs text-slate-400">
                    <span className="font-mono text-slate-200 tabular-nums">
                      {completedCount}/{totalCount}
                    </span>{' '}
                    missions completed · Progress saved locally
                  </p>
                </div>

                {/* Segmented Filter Control */}
                <div
                  className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-[#0E1420] p-0.5"
                  role="tablist"
                  aria-label="Filter missions by track"
                >
                  {(
                    [
                      { id: 'all', label: `All (${totalCount})` },
                      { id: 'triage', label: `Live Triage (${TRACK_META.triage.count})` },
                      { id: 'builder', label: `Builder (${TRACK_META.builder.count})` },
                      { id: 'fhir', label: `V2-to-FHIR (${TRACK_META.fhir.count})` },
                      { id: 'cert', label: `Cert Prep (${TRACK_META.cert.count})` },
                      { id: 'analyst', label: `Job-Ready Analyst (${TRACK_META.analyst.count})` },
                      { id: 'bookmarks', label: `Review Later (${bookmarkedIds.length})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={trackFilter === tab.id}
                      onClick={() => {
                        handlePlaySound('click');
                        setTrackFilter(tab.id);
                      }}
                      className={`flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                        trackFilter === tab.id
                          ? tab.id === 'bookmarks'
                            ? 'bg-amber-500/20 text-amber-200'
                            : 'bg-slate-800 text-slate-100'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {tab.id === 'bookmarks' && (
                        <Bookmark
                          className={`h-3 w-3 ${
                            bookmarkedIds.length > 0 ? 'fill-amber-400 text-amber-400' : ''
                          }`}
                          aria-hidden="true"
                        />
                      )}
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Compact 5-Track Quick-Jump Cards */}
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                {(
                  [
                    {
                      id: 'triage' as const,
                      icon: Stethoscope,
                      accent: 'text-rose-400',
                      ringActive: 'border-rose-500/50 bg-[#121926]',
                      meta: TRACK_META.triage,
                    },
                    {
                      id: 'builder' as const,
                      icon: Hammer,
                      accent: 'text-amber-400',
                      ringActive: 'border-amber-500/50 bg-[#121926]',
                      meta: TRACK_META.builder,
                    },
                    {
                      id: 'fhir' as const,
                      icon: Braces,
                      accent: 'text-cyan-400',
                      ringActive: 'border-cyan-500/50 bg-[#121926]',
                      meta: TRACK_META.fhir,
                    },
                    {
                      id: 'cert' as const,
                      icon: GraduationCap,
                      accent: 'text-emerald-400',
                      ringActive: 'border-emerald-500/50 bg-[#121926]',
                      meta: TRACK_META.cert,
                    },
                    {
                      id: 'analyst' as const,
                      icon: Briefcase,
                      accent: 'text-violet-400',
                      ringActive: 'border-violet-500/50 bg-[#121926]',
                      meta: TRACK_META.analyst,
                    },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  const trackDone = MISSIONS.filter(
                    (m) => m.track === t.id && progress.completedMissionIds.includes(m.id)
                  ).length;
                  const isActive = trackFilter === t.id;

                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        handlePlaySound('click');
                        setTrackFilter(isActive ? 'all' : t.id);
                      }}
                      className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                        isActive
                          ? t.ringActive
                          : 'border-slate-800/90 bg-[#0F1623]/90 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <Icon className={`h-3.5 w-3.5 shrink-0 ${t.accent}`} aria-hidden="true" />
                          <span className="truncate text-xs font-semibold text-slate-100">
                            {t.meta.name}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                          {trackDone}/{t.meta.count}
                        </span>
                      </div>
                      <p className="line-clamp-2 text-[11px] leading-snug text-slate-400">
                        {t.meta.tagline}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Missions Grid (First row clearly visible above fold at 1440x900) */}
            <section aria-label="Mission scenarios">
              {trackFilter === 'bookmarks' && visibleMissions.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-700/90 bg-[#0F1623]/70 px-6 py-10 text-center">
                  <Bookmark className="mx-auto h-6 w-6 text-amber-400/70" aria-hidden="true" />
                  <p className="mt-2.5 text-sm font-semibold text-slate-200">
                    No bookmarked notes yet
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Solve any mission, open its Analyst Deep Dive panel, and click{' '}
                    <span className="font-medium text-amber-200">Review Later</span> to save tricky HL7 rules and interview Q&amp;As here.
                  </p>
                </div>
              ) : (
                <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  {visibleMissions.map((mission) => {
                    const isDone = progress.completedMissionIds.includes(mission.id);
                    const isSaved = bookmarkedIds.includes(mission.id);
                    const bestTime = progress.bestTimes[mission.id];

                    return (
                      <button
                        key={mission.id}
                        type="button"
                        onClick={() => handleLaunchMission(mission)}
                        className={`group flex h-full flex-col justify-between gap-3 rounded-xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                          isDone
                            ? 'border-emerald-500/35 bg-[#0F1824] hover:border-emerald-400/60'
                            : 'border-slate-800/90 bg-[#0F1623]/90 hover:border-cyan-500/50 hover:bg-[#121B2B]'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-1.5 text-slate-400">
                              <span
                                className={`font-mono font-semibold ${
                                  mission.track === 'fhir'
                                    ? 'text-cyan-400'
                                    : mission.track === 'builder'
                                      ? 'text-amber-300'
                                      : mission.track === 'analyst'
                                        ? 'text-violet-300'
                                        : mission.track === 'cert'
                                          ? mission.certPack === 'fhir-r4'
                                            ? 'text-cyan-300'
                                            : 'text-emerald-300'
                                          : mission.difficulty === 'Critical'
                                            ? 'text-rose-400'
                                            : 'text-emerald-300'
                                }`}
                              >
                                {mission.code}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{mission.difficulty}</span>
                              {mission.seniorBonus && (
                                <span className="rounded bg-violet-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-violet-300">
                                  Senior
                                </span>
                              )}
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5">
                              {isSaved && (
                                <Bookmark
                                  className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                                  aria-label="Bookmarked for review"
                                />
                              )}
                              {isDone && (
                                <CheckCircle2
                                  className="h-4 w-4 text-emerald-400"
                                  aria-label="Completed"
                                />
                              )}
                            </div>
                          </div>

                          <h3 className="text-[15px] font-semibold leading-snug text-slate-100 group-hover:text-white">
                            {mission.title}
                          </h3>
                          <p className="text-xs leading-relaxed text-slate-400">
                            {mission.subtitle}
                          </p>
                        </div>

                        <div className="flex items-center justify-between border-t border-slate-800/70 pt-2.5 text-xs">
                          <span className="font-mono text-slate-300 tabular-nums">
                            +{mission.xpReward} XP
                            {bestTime !== undefined && (
                              <span className="ml-2 text-slate-500">· Best {bestTime}s</span>
                            )}
                          </span>
                          <span className="flex items-center gap-1 font-medium text-cyan-400 transition-transform group-hover:translate-x-0.5">
                            {isDone ? 'Replay' : 'Launch'}
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Minimal Footer */}
            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/70 pt-5 text-xs text-slate-500">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="text-slate-400">
                  HL7 LiveLab · Practical HL7 v2.x &amp; FHIR R4 Training
                </span>
                <span className="hidden text-slate-700 sm:inline" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 text-emerald-400/90">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  100% synthetic data · Zero PHI · Client-side only
                </span>
              </div>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    handlePlaySound('click');
                    setAboutOpen(true);
                  }}
                  className="flex items-center gap-1.5 text-slate-400 transition-colors hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  <Info className="h-3.5 w-3.5" aria-hidden="true" />
                  About this lab
                </button>
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="flex items-center gap-1.5 text-slate-500 hover:text-slate-300"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Reset progress
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-amber-300">Clear XP &amp; streak?</span>
                    <button
                      type="button"
                      onClick={handleResetProgress}
                      className="font-semibold text-rose-400 hover:text-rose-300"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="text-slate-400 hover:text-slate-200"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </footer>
          </div>
        )}
      </main>

      <CheatSheetDrawer
        open={cheatSheetOpen}
        onClose={() => setCheatSheetOpen(false)}
      />

      <RoadmapDrawer
        open={roadmapOpen}
        checkedIds={progress.roadmapCheckedIds ?? []}
        onToggleItem={(itemId) => {
          handlePlaySound('click');
          setProgress((prev) => toggleRoadmapItem(prev, itemId));
        }}
        onClose={() => setRoadmapOpen(false)}
      />

      <AboutLabDrawer open={aboutOpen} onClose={() => setAboutOpen(false)} />

      <RankBadgeModal
        open={rankCardOpen}
        progress={progress}
        onChangeDisplayName={(name) =>
          setProgress((prev) => setDisplayName(prev, name))
        }
        onClose={() => setRankCardOpen(false)}
      />
    </div>
  );
}
