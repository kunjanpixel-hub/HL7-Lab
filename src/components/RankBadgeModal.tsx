import { useState } from 'react';
import {
  Activity,
  Award,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Flame,
  Target,
  User,
  X,
} from 'lucide-react';
import { MISSIONS } from '../data/missions';
import type { UserProgress } from '../types/hl7';
import { getAccuracyPct, getRankForXp, getRankProgressPct } from '../utils/progress';
import { downloadRankCardPng } from '../utils/rankCardPng';
import {
  buildLinkedInShareUrl,
  detectShareUrl,
  formatLinkedInSummary,
  getReadinessBadges,
  getTrackSummaries,
} from '../utils/shareSummary';

interface RankBadgeModalProps {
  open: boolean;
  progress: UserProgress;
  onChangeDisplayName: (name: string) => void;
  onClose: () => void;
}

export function RankBadgeModal({
  open,
  progress,
  onChangeDisplayName,
  onClose,
}: RankBadgeModalProps) {
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  if (!open) return null;

  const displayName = (progress.displayName ?? '').trim();

  const rank = getRankForXp(progress.xp);
  const rankPct = getRankProgressPct(progress.xp);
  const accuracy = progress.totalAttempts > 0 ? `${getAccuracyPct(progress)}%` : '—';
  const tracks = getTrackSummaries(MISSIONS, progress.completedMissionIds);
  const readiness = getReadinessBadges(MISSIONS, progress.completedMissionIds);
  const completedCount = progress.completedMissionIds.length;
  const totalCount = MISSIONS.length;
  const shareInfo = detectShareUrl();
  const linkedInShareUrl = buildLinkedInShareUrl(shareInfo.linkedInTargetUrl);

  const handleCopy = async () => {
    // Re-read location dynamically at click time
    const liveShare = detectShareUrl();
    const text = formatLinkedInSummary(progress, MISSIONS, liveShare.shareUrl);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for restricted iframe clipboard contexts
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', 'true');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
      } finally {
        document.body.removeChild(textarea);
      }
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
  };

  const handleDownloadPng = () => {
    const liveShare = detectShareUrl();
    const ok = downloadRankCardPng(progress, MISSIONS, liveShare.watermarkHost);
    if (ok) {
      setDownloaded(true);
      window.setTimeout(() => setDownloaded(false), 2200);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Share Rank Card"
    >
      <div
        className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="animate-fade-lift relative z-10 w-full max-w-lg space-y-4">
        {/* Top Modal Controls */}
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-semibold text-slate-200">Share Rank Card</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share rank card modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 transition-colors hover:border-slate-500 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Optional Personalization Input (kept outside screenshot card box) */}
        <div className="flex items-center gap-2.5 rounded-xl border border-slate-800/90 bg-[#0F1623]/90 px-3.5 py-2">
          <User className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <label htmlFor="rank-card-name" className="sr-only">
            Your name on card (optional)
          </label>
          <input
            id="rank-card-name"
            type="text"
            maxLength={40}
            value={progress.displayName ?? ''}
            onChange={(e) => onChangeDisplayName(e.target.value)}
            placeholder="Add your name to personalize this badge (optional)"
            className="w-full bg-transparent text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          {displayName && (
            <button
              type="button"
              onClick={() => onChangeDisplayName('')}
              className="shrink-0 text-[11px] font-medium text-slate-400 transition-colors hover:text-slate-200"
            >
              Clear
            </button>
          )}
        </div>

        {/* Screenshot-ready Visual Badge Card */}
        <div
          id="hl7-livelab-rank-card"
          className="relative overflow-hidden rounded-2xl border border-cyan-500/35 bg-gradient-to-br from-[#0F1726] via-[#0C121D] to-[#0A1A1E] p-6 shadow-2xl"
        >
          {/* Subtle architectural top edge highlight */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent"
            aria-hidden="true"
          />

          {/* Brand & Credential Header */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-500/40 bg-cyan-500/12 text-cyan-300">
                <Activity className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold tracking-tight text-slate-100">
                  HL7 <span className="text-cyan-400">LiveLab</span>
                </p>
                <p className="text-[11px] text-slate-400">Clinical Interface Credential</p>
              </div>
            </div>

            <span className="font-mono text-xs font-semibold text-emerald-300 tabular-nums">
              {completedCount}/{totalCount} cleared
            </span>
          </div>

          {/* Main Rank Spotlight */}
          <div className="mt-6 flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-cyan-400/50 bg-gradient-to-br from-cyan-500/20 to-emerald-500/15">
              <Award className="h-7 w-7 text-cyan-300" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-mono text-xs font-semibold text-cyan-400">
                {displayName
                  ? `${displayName} · Analyst Rank L${rank.level}`
                  : `Analyst Rank · Level ${rank.level}`}
              </p>
              <h3 className="truncate text-xl font-bold tracking-tight text-white sm:text-2xl">
                {rank.title}
              </h3>
              <div className="mt-2 flex items-center gap-2.5">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400"
                    style={{ width: `${rankPct}%` }}
                  />
                </div>
                <span className="font-mono text-[11px] text-slate-300 tabular-nums whitespace-nowrap">
                  {rank.nextTitle ? `${rankPct}% to L${rank.level + 1}` : 'Max Rank'}
                </span>
              </div>
            </div>
          </div>

          {/* 3-Column Metrics Row */}
          <div className="mt-6 grid grid-cols-3 divide-x divide-slate-800/90 rounded-xl border border-slate-800/90 bg-[#0A0E16]/80 py-3.5 text-center">
            <div>
              <p className="font-mono text-lg font-bold text-slate-100 tabular-nums">
                {progress.xp}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">Total XP</p>
            </div>
            <div>
              <p className="flex items-center justify-center gap-1 font-mono text-lg font-bold text-amber-300 tabular-nums">
                <Flame className="h-4 w-4 text-amber-400" aria-hidden="true" />
                {progress.streak}d
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">Streak</p>
            </div>
            <div>
              <p className="flex items-center justify-center gap-1 font-mono text-lg font-bold text-emerald-300 tabular-nums">
                <Target className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                {accuracy}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">Accuracy</p>
            </div>
          </div>

          {/* Track Completion Bars */}
          <div className="mt-5 space-y-2.5">
            {tracks.map((track) => {
              const pct = track.total > 0 ? Math.round((track.done / track.total) * 100) : 0;
              return (
                <div key={track.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-slate-200">
                      {track.done === track.total && track.total > 0 && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      )}
                      {track.label}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                      {track.done}/{track.total}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-800/90">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        track.done === track.total && track.total > 0
                          ? 'bg-emerald-400'
                          : 'bg-cyan-400/90'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Exam & Job Readiness Badges */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {readiness.map((b) => (
              <span
                key={b.id}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[10px] font-semibold ${
                  b.earned
                    ? 'border-emerald-400/55 bg-emerald-500/15 text-emerald-200'
                    : 'border-slate-700/80 bg-slate-900/60 text-slate-400'
                }`}
              >
                <CheckCircle2
                  className={`h-3 w-3 ${b.earned ? 'text-emerald-400' : 'text-slate-600'}`}
                  aria-hidden="true"
                />
                <span>{b.label}</span>
                <span className="tabular-nums opacity-75">
                  {b.done}/{b.total}
                </span>
              </span>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-800/80 pt-3 font-mono text-[11px]">
            <span className="text-slate-400">
              {(progress.dailyPagerClears ?? 0) > 0 ? (
                <>
                  On-Call Pager drills:{' '}
                  <span className="text-amber-300">{progress.dailyPagerClears}</span>
                </>
              ) : (
                <span className="text-slate-500">HL7 v2.x &amp; FHIR R4</span>
              )}
            </span>
            {shareInfo.watermarkHost && (
              <span
                data-testid="rank-card-watermark"
                className="truncate text-slate-400/75"
              >
                {shareInfo.watermarkHost}
              </span>
            )}
          </div>
        </div>

        {/* Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-800 bg-[#0F1623] px-4 py-3">
          <button
            type="button"
            onClick={handleDownloadPng}
            className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-500/50 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            {downloaded ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                Saved PNG
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download PNG
              </>
            )}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={linkedInShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs font-semibold text-slate-100 transition-colors hover:border-cyan-500/50 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <ExternalLink className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
              Share on LinkedIn
            </a>

            <button
              type="button"
              onClick={handleCopy}
              className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                copied
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Copied Summary
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy Summary
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
