import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BellRing,
  CheckCircle2,
  Clock,
  Flame,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Timer,
} from 'lucide-react';
import type { Mission, PipelineStatus, UserProgress } from '../types/hl7';
import { DAILY_PAGER_XP_BONUS, formatLocalDateKey, getRankForXp } from '../utils/progress';
import { AnalystDeepDive } from './AnalystDeepDive';
import { BurstEffect } from './BurstEffect';
import { BuilderWorkbench } from './BuilderWorkbench';
import { FhirWorkbench } from './FhirWorkbench';
import { PipelineVisualizer } from './PipelineVisualizer';
import { ScenarioWorkbench } from './ScenarioWorkbench';
import { TriageWorkbench } from './TriageWorkbench';

const PAGER_LIMIT_SECONDS = 60;

interface MissionWorkspaceProps {
  mission: Mission;
  nextMission: Mission | null;
  progress: UserProgress;
  isDailyPager?: boolean;
  onBack: () => void;
  onNextMission: (mission: Mission) => void;
  onLaunchAnotherPager?: () => void;
  onUseHint: (mission: Mission) => void;
  onRecordAttempt: (isCorrect: boolean) => void;
  onCompleteMission: (
    mission: Mission,
    elapsedSeconds: number
  ) => { awardedXp: number; leveledUp: boolean; isMilestoneStreak: boolean };
  onToggleBookmark: (missionId: string) => void;
  onPlaySound: (type: 'click' | 'ack' | 'nak' | 'hint' | 'levelup') => void;
}

export function MissionWorkspace({
  mission,
  nextMission,
  progress,
  isDailyPager = false,
  onBack,
  onNextMission,
  onLaunchAnotherPager,
  onUseHint,
  onRecordAttempt,
  onCompleteMission,
  onToggleBookmark,
  onPlaySound,
}: MissionWorkspaceProps) {
  const [hintActive, setHintActive] = useState(
    !isDailyPager && progress.hintedMissionIds.includes(mission.id)
  );
  const [solved, setSolved] = useState(false);
  const [showDebrief, setShowDebrief] = useState(false);
  const [pipelineSpotlight, setPipelineSpotlight] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [attemptKey, setAttemptKey] = useState(0);
  const pipelineContainerRef = useRef<HTMLDivElement>(null);
  const spotlightTimerRef = useRef<number | null>(null);
  const debriefTimerRef = useRef<number | null>(null);
  const [pipelineStatus, setPipelineStatus] = useState<PipelineStatus>(
    mission.track === 'triage'
      ? mission.initialNak.code === 'AR'
        ? 'nak-ar'
        : 'nak-ae'
      : 'idle'
  );
  const [pipelineMsg, setPipelineMsg] = useState<string | undefined>(
    mission.track === 'triage'
      ? `NAK (${mission.initialNak.code}) · ${mission.initialNak.message}`
      : undefined
  );
  const [burstKey, setBurstKey] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [completionInfo, setCompletionInfo] = useState<{
    awardedXp: number;
    leveledUp: boolean;
    isMilestoneStreak: boolean;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (spotlightTimerRef.current !== null) {
        window.clearTimeout(spotlightTimerRef.current);
      }
      if (debriefTimerRef.current !== null) {
        window.clearTimeout(debriefTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (solved || timedOut) return;
    const id = window.setInterval(() => {
      setElapsed((e) => {
        const next = e + 1;
        if (isDailyPager && next >= PAGER_LIMIT_SECONDS) {
          setTimedOut(true);
          onPlaySound('nak');
          return PAGER_LIMIT_SECONDS;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [solved, timedOut, isDailyPager, onPlaySound]);

  const hintAlreadyPaid = progress.hintedMissionIds.includes(mission.id);
  const remaining = Math.max(0, PAGER_LIMIT_SECONDS - elapsed);
  const urgent = isDailyPager && !solved && !timedOut && remaining <= 15;
  const pagerBonusLabel =
    progress.dailyPagerDate === formatLocalDateKey() ? '+25 XP' : `+${DAILY_PAGER_XP_BONUS} XP`;

  const handleToggleHint = () => {
    if (!hintActive) {
      if (!hintAlreadyPaid) {
        onUseHint(mission);
      }
      onPlaySound('hint');
    } else {
      onPlaySound('click');
    }
    setHintActive((prev) => !prev);
  };

  const handleRetryPager = () => {
    onPlaySound('click');
    if (spotlightTimerRef.current !== null) {
      window.clearTimeout(spotlightTimerRef.current);
    }
    if (debriefTimerRef.current !== null) {
      window.clearTimeout(debriefTimerRef.current);
    }
    setElapsed(0);
    setTimedOut(false);
    setSolved(false);
    setShowDebrief(false);
    setPipelineSpotlight(false);
    setAttemptKey((k) => k + 1);
    if (mission.track === 'triage') {
      setPipelineStatus(mission.initialNak.code === 'AR' ? 'nak-ar' : 'nak-ae');
      setPipelineMsg(`NAK (${mission.initialNak.code}) · ${mission.initialNak.message}`);
    } else {
      setPipelineStatus('idle');
      setPipelineMsg(undefined);
    }
  };

  const handleSuccess = (statusMessage: string) => {
    setPipelineStatus('ack');
    setPipelineMsg(statusMessage);
    setSolved(true);
    setPipelineSpotlight(true);
    const info = onCompleteMission(mission, elapsed);
    setCompletionInfo(info);
    setBurstKey((k) => k + 1);

    // Smoothly bring the pipeline visualizer into center view so the learner
    // watches the red NAK packet flip to green ACK (AA) with the spotlight pulse.
    pipelineContainerRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });

    if (spotlightTimerRef.current !== null) {
      window.clearTimeout(spotlightTimerRef.current);
    }
    spotlightTimerRef.current = window.setTimeout(() => {
      setPipelineSpotlight(false);
      spotlightTimerRef.current = null;
    }, 2000);

    // Brief beat synced with the packet crossing the pipeline before revealing the Next Mission debrief
    if (debriefTimerRef.current !== null) {
      window.clearTimeout(debriefTimerRef.current);
    }
    debriefTimerRef.current = window.setTimeout(() => {
      setShowDebrief(true);
      debriefTimerRef.current = null;
    }, 520);

    if (info.leveledUp || info.isMilestoneStreak) {
      onPlaySound('levelup');
    } else {
      onPlaySound('ack');
    }
  };

  const handleFailure = (ackCode: 'AE' | 'AR', statusMessage: string) => {
    setPipelineStatus(ackCode === 'AR' ? 'nak-ar' : 'nak-ae');
    setPipelineMsg(statusMessage);
    onPlaySound('nak');
  };

  const rank = getRankForXp(progress.xp);
  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4 px-4 py-4 sm:px-6 sm:py-6">
      {/* Workspace Breadcrumb & Utility Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Mission Control
        </button>

        <div className="flex flex-wrap items-center gap-3">
          {isDailyPager ? (
            <span
              className={`flex items-center gap-1.5 font-mono text-xs font-semibold tabular-nums ${
                timedOut
                  ? 'text-rose-400'
                  : urgent
                    ? 'text-amber-300'
                    : 'text-cyan-300'
              }`}
              aria-label={`Time remaining: ${remaining} seconds`}
            >
              <Timer className="h-3.5 w-3.5" aria-hidden="true" />
              {formatTime(remaining)} left
            </span>
          ) : (
            <span className="flex items-center gap-1.5 font-mono text-xs text-slate-400 tabular-nums">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {formatTime(elapsed)}
            </span>
          )}

          <button
            type="button"
            onClick={handleToggleHint}
            aria-pressed={hintActive}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              hintActive
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-200'
                : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-amber-500/40 hover:text-amber-200'
            }`}
          >
            <Lightbulb className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            <span>
              Peek at Spec
              {!hintAlreadyPaid && !hintActive && (
                <span className="ml-1 font-mono text-[11px] text-amber-300">
                  (-{mission.hintCost} XP)
                </span>
              )}
            </span>
          </button>
        </div>
      </div>

      {/* Daily On-Call Pager 60s Countdown Strip */}
      {isDailyPager && (
        <div
          className={`space-y-2 rounded-xl border px-4 py-3 ${
            timedOut
              ? 'border-rose-500/50 bg-rose-500/[0.08]'
              : urgent
                ? 'border-amber-500/50 bg-amber-500/[0.08]'
                : 'border-cyan-500/35 bg-cyan-500/[0.06]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-slate-100">
              <BellRing
                className={`h-4 w-4 ${
                  timedOut ? 'text-rose-400' : urgent ? 'text-amber-400' : 'text-cyan-400'
                }`}
                aria-hidden="true"
              />
              <span>
                {timedOut
                  ? 'On-Call SLA Breached (60s expired)'
                  : 'Daily On-Call Pager · 60-Second Incident'}
              </span>
            </div>
            <span className="font-mono text-[11px] text-slate-300 tabular-nums">
              {solved ? 'Cleared!' : `${pagerBonusLabel} + Streak Credit`}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-900">
            <div
              className={`h-full transition-all duration-700 ${
                solved
                  ? 'bg-emerald-400'
                  : timedOut
                    ? 'bg-rose-500'
                    : urgent
                      ? 'bg-amber-400'
                      : 'bg-cyan-400'
              }`}
              style={{ width: `${Math.round((remaining / PAGER_LIMIT_SECONDS) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Live Mission Brief */}
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span className="font-mono font-semibold text-cyan-400">{mission.code}</span>
          <span aria-hidden="true">·</span>
          <span>{isDailyPager ? 'On-Call Drill' : mission.difficulty}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-emerald-300">
            {isDailyPager ? pagerBonusLabel : `+${mission.xpReward} XP`}
          </span>
          <span aria-hidden="true">·</span>
          <span>{isDailyPager ? '60s SLA' : `Est. ${mission.estimatedSeconds}s`}</span>
        </div>
        <h1 className="text-xl font-bold tracking-tight text-slate-100 sm:text-2xl">
          {mission.title}
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-300">{mission.brief}</p>
      </div>

      {/* Hint Banner (when toggled on) */}
      {hintActive && (
        <div
          role="note"
          className="animate-fade-lift flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/[0.07] px-4 py-3 text-xs text-amber-100 sm:text-sm"
        >
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
          <span>
            <strong className="font-semibold text-amber-300">Spec Hint:</strong> {mission.hintText}
          </span>
        </div>
      )}

      {/* Animated Hospital Pipeline */}
      <div ref={pipelineContainerRef} className="scroll-mt-20">
        <PipelineVisualizer
          nodes={mission.pipelineNodes}
          status={pipelineStatus}
          failureNodeIndex={mission.failureNodeIndex}
          statusMessage={pipelineMsg}
          packetLabel={mission.code}
          compact
          spotlight={pipelineSpotlight}
        />
      </div>

      {/* Timeout Recovery Banner */}
      {timedOut && !solved ? (
        <div
          role="alert"
          className="animate-fade-lift flex flex-col items-start justify-between gap-4 rounded-xl border border-rose-500/45 bg-rose-500/[0.08] p-5 sm:flex-row sm:items-center"
        >
          <div>
            <h2 className="text-base font-bold text-rose-200">
              Timer ran out before ACK (AA) cleared
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              No worries—retry this 60-second page or spin up a fresh randomized incident to keep your streak alive.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              onClick={handleRetryPager}
              className="flex items-center gap-2 whitespace-nowrap rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry 60s Drill
            </button>
            {onLaunchAnotherPager && (
              <button
                type="button"
                onClick={onLaunchAnotherPager}
                className="whitespace-nowrap rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-200 hover:border-slate-500"
              >
                New Incident
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {mission.track === 'triage' && (
            <TriageWorkbench
              key={attemptKey}
              mission={mission}
              hintActive={hintActive}
              solved={solved}
              onTick={() => onPlaySound('click')}
              onAttempt={(res) => {
                if (res.isCorrect) {
                  handleSuccess(res.statusMessage);
                } else {
                  onRecordAttempt(false);
                  handleFailure(res.ackCode === 'AR' ? 'AR' : 'AE', res.statusMessage);
                }
              }}
            />
          )}

          {mission.track === 'builder' && (
            <BuilderWorkbench
              key={attemptKey}
              mission={mission}
              hintActive={hintActive}
              solved={solved}
              onTick={() => onPlaySound('click')}
              onAttempt={(res) => {
                if (res.isCorrect) {
                  handleSuccess(res.statusMessage);
                } else {
                  onRecordAttempt(false);
                  handleFailure('AE', res.statusMessage);
                }
              }}
            />
          )}

          {mission.track === 'fhir' && (
            <FhirWorkbench
              key={attemptKey}
              mission={mission}
              hintActive={hintActive}
              solved={solved}
              onAttempt={(res) => {
                if (res.isCorrect && res.isFinalComplete) {
                  handleSuccess(res.statusMessage);
                } else if (res.isCorrect) {
                  onRecordAttempt(true);
                  onPlaySound('click');
                } else {
                  onRecordAttempt(false);
                  handleFailure('AE', res.statusMessage);
                }
              }}
            />
          )}

          {(mission.track === 'cert' || mission.track === 'analyst') && (
            <ScenarioWorkbench
              key={attemptKey}
              mission={mission}
              hintActive={hintActive}
              solved={solved}
              onTick={() => onPlaySound('click')}
              onAttempt={(res) => {
                if (res.isCorrect) {
                  handleSuccess(res.statusMessage);
                } else {
                  onRecordAttempt(false);
                  handleFailure(res.ackCode === 'AR' ? 'AR' : 'AE', res.statusMessage);
                }
              }}
            />
          )}
        </>
      )}

      {/* X-Ray Debrief Panel (Appears after ACK pipeline pulse) */}
      {solved && showDebrief && completionInfo && (
        <section
          aria-label="X-Ray Debrief"
          className="animate-fade-lift relative overflow-hidden rounded-xl border border-emerald-500/45 bg-gradient-to-br from-emerald-500/[0.1] via-[#0F1824] to-[#0D131F] p-5 sm:p-6"
        >
          <BurstEffect
            triggerKey={burstKey}
            tone={completionInfo.leveledUp ? 'amber' : 'emerald'}
          />

          <div className="relative z-10 flex flex-col gap-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isDailyPager
                      ? `On-Call Pager Cleared in ${elapsed}s · ACK (AA)`
                      : 'X-Ray Debrief · ACK (AA) Confirmed'}
                  </span>
                  {completionInfo.awardedXp > 0 ? (
                    <span className="font-mono text-amber-300">
                      +{completionInfo.awardedXp} XP earned
                    </span>
                  ) : (
                    <span className="font-mono text-slate-400">Replay complete</span>
                  )}
                </div>
                <h2 className="text-lg font-bold text-slate-100 sm:text-xl">
                  {mission.xrayDebrief.headline}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {completionInfo.leveledUp && (
                  <div className="flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200">
                    <Award className="h-4 w-4 text-amber-400" aria-hidden="true" />
                    Rank Up: L{rank.level} {rank.title}
                  </div>
                )}
                {completionInfo.isMilestoneStreak && (
                  <div className="flex items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200">
                    <Flame className="h-4 w-4 text-amber-400" aria-hidden="true" />
                    {progress.streak}-day streak milestone
                  </div>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-xs font-semibold text-slate-200">Why it matters in production</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {mission.xrayDebrief.whyItMatters}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-cyan-300">HIM → Analyst Bridge</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {mission.xrayDebrief.himBridge}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-emerald-300">Spec Rule to Remember</p>
                <p className="mt-1 font-mono text-[11px] leading-relaxed text-slate-200">
                  {mission.xrayDebrief.specRule}
                </p>
              </div>
            </div>

            <AnalystDeepDive
              mission={mission}
              isBookmarked={(progress.bookmarkedMissionIds ?? []).includes(mission.id)}
              onToggleBookmark={onToggleBookmark}
              onTick={() => onPlaySound('click')}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
              <button
                type="button"
                onClick={onBack}
                className="text-xs font-medium text-slate-300 hover:text-white"
              >
                Return to Mission Control
              </button>

              {isDailyPager && onLaunchAnotherPager ? (
                <button
                  type="button"
                  onClick={onLaunchAnotherPager}
                  className="flex items-center gap-2 whitespace-nowrap rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
                >
                  <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                  Next Random Incident (60s)
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : nextMission ? (
                <button
                  type="button"
                  onClick={() => onNextMission(nextMission)}
                  className="flex items-center gap-2 whitespace-nowrap rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Next: {nextMission.code} — {nextMission.title}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onBack}
                  className="flex items-center gap-2 whitespace-nowrap rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400"
                >
                  All Missions Complete
                </button>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
