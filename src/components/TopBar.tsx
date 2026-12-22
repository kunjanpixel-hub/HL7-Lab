import {
  Activity,
  BookOpen,
  Calendar,
  Flame,
  Share2,
  Target,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { UserProgress } from '../types/hl7';
import { getAccuracyPct, getRankForXp, getRankProgressPct } from '../utils/progress';

interface TopBarProps {
  progress: UserProgress;
  onGoHome: () => void;
  onToggleSound: () => void;
  onOpenRoadmap: () => void;
  onOpenCheatSheet: () => void;
  onOpenRankCard: () => void;
}

export function TopBar({
  progress,
  onGoHome,
  onToggleSound,
  onOpenRoadmap,
  onOpenCheatSheet,
  onOpenRankCard,
}: TopBarProps) {
  const rank = getRankForXp(progress.xp);
  const pct = getRankProgressPct(progress.xp);
  const accuracy = getAccuracyPct(progress);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0B0F17]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
        {/* Zone 1: Brand mark (single-line wordmark) */}
        <button
          type="button"
          onClick={onGoHome}
          className="group flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          aria-label="HL7 LiveLab — Return to Mission Control"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400 transition-colors group-hover:border-cyan-400/60 group-hover:bg-cyan-500/15">
            <Activity className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-base font-bold tracking-tight text-slate-100 sm:text-lg">
            HL7 <span className="text-cyan-400">LiveLab</span>
          </span>
        </button>

        {/* Zone 2: Live Analyst Progress Metrics (XP block opens Share Rank Card modal) */}
        <div className="hidden items-center gap-5 md:flex" aria-label="Analyst progress metrics">
          <button
            type="button"
            onClick={onOpenRankCard}
            aria-label="Share Rank Card"
            className="group flex items-center gap-3 rounded-lg border border-transparent px-2.5 py-1 text-left transition-colors hover:border-cyan-500/40 hover:bg-cyan-500/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <div className="text-right">
              <div className="flex items-center justify-end gap-2 text-xs font-medium text-slate-200 whitespace-nowrap">
                <span className="font-mono text-cyan-400">L{rank.level}</span>
                <span>{rank.title}</span>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <div className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums whitespace-nowrap">
                  {progress.xp} XP
                </span>
              </div>
            </div>
            <Share2
              className="h-3.5 w-3.5 text-slate-500 transition-colors group-hover:text-cyan-400"
              aria-hidden="true"
            />
          </button>

          <span className="h-6 w-px bg-slate-800" aria-hidden="true" />

          {/* Streak */}
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <Flame
              className={`h-4 w-4 ${progress.streak > 0 ? 'text-amber-400' : 'text-slate-500'}`}
              aria-hidden="true"
            />
            <span className="font-mono text-sm font-semibold text-slate-100 tabular-nums">
              {progress.streak}
            </span>
            <span className="text-xs text-slate-400">day streak</span>
          </div>

          <span className="h-6 w-px bg-slate-800" aria-hidden="true" />

          {/* Accuracy */}
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <Target className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            <span className="font-mono text-sm font-semibold text-slate-100 tabular-nums">
              {progress.totalAttempts > 0 ? `${accuracy}%` : '—'}
            </span>
            <span className="text-xs text-slate-400">accuracy</span>
          </div>
        </div>

        {/* Zone 3: Sound toggle + Quick Cheat Sheet Drawer */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={progress.soundEnabled ? 'Mute sound and haptics' : 'Enable sound and haptics'}
            aria-pressed={progress.soundEnabled}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/70 text-slate-300 transition-colors hover:border-slate-700 hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            {progress.soundEnabled ? (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-500" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenRoadmap}
            className="flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-emerald-500/35 bg-emerald-500/[0.08] px-2.5 text-xs font-medium text-emerald-200 transition-colors hover:border-emerald-400/60 hover:bg-emerald-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 sm:px-3"
          >
            <Calendar className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span className="hidden sm:inline">16-Week Track</span>
            <span className="sm:hidden">Track</span>
          </button>

          <button
            type="button"
            onClick={onOpenCheatSheet}
            className="flex h-9 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-500/50 hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 sm:px-3.5"
          >
            <BookOpen className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
            <span>Cheat Sheet</span>
          </button>
        </div>
      </div>

      {/* Compact mobile progress strip (clickable to share rank card) */}
      <div className="flex items-center justify-between border-t border-slate-800/60 px-4 py-1.5 text-xs md:hidden">
        <button
          type="button"
          onClick={onOpenRankCard}
          aria-label="Share Rank Card"
          className="flex items-center gap-1.5 text-slate-300 hover:text-cyan-300"
        >
          <span className="font-mono font-semibold text-cyan-400">L{rank.level}</span>
          <span className="truncate max-w-[120px]">{rank.title}</span>
          <span className="text-slate-600">·</span>
          <span className="font-mono text-slate-300 tabular-nums">{progress.xp} XP</span>
          <Share2 className="h-3 w-3 text-slate-500" aria-hidden="true" />
        </button>
        <div className="flex items-center gap-3 font-mono tabular-nums">
          <span className="flex items-center gap-1 text-amber-300">
            <Flame className="h-3 w-3" aria-hidden="true" />
            {progress.streak}d
          </span>
          <span className="text-emerald-300">
            {progress.totalAttempts > 0 ? `${accuracy}%` : '—'}
          </span>
        </div>
      </div>
    </header>
  );
}
