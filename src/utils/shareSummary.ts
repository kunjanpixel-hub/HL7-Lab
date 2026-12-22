import type { Mission, UserProgress } from '../types/hl7';
import { getAccuracyPct, getRankForXp } from './progress';

export interface TrackSummary {
  id: 'triage' | 'builder' | 'fhir' | 'cert' | 'analyst';
  label: string;
  done: number;
  total: number;
}

export interface ReadinessBadge {
  id: 'v28' | 'fhir-r4' | 'job-ready';
  label: string;
  done: number;
  total: number;
  earned: boolean;
}

export interface LocationLike {
  origin: string;
  pathname: string;
  href: string;
  hostname: string;
  host: string;
}

export interface ShareUrlInfo {
  /** Clean live URL (`origin + pathname`) suitable for LinkedIn posts, or null on internal dev hosts */
  shareUrl: string | null;
  /** URL passed to LinkedIn's share-offsite endpoint (falls back to href if internal) */
  linkedInTargetUrl: string;
  /** Hostname/host watermark printed subtly on the Rank Card & PNG */
  watermarkHost: string;
  /** True when running on localhost or an internal preview hostname */
  isInternalPreview: boolean;
}

export function isInternalPreviewHost(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase();
  if (!normalized) return true;
  if (
    normalized === 'localhost' ||
    normalized === '127.0.0.1' ||
    normalized === '0.0.0.0' ||
    normalized === '::1' ||
    normalized === '[::1]'
  ) {
    return true;
  }
  if (normalized.endsWith('.local')) return true;
  // Temporary AI Studio dev preview hosts
  if (normalized.startsWith('ais-dev-')) return true;
  return false;
}

/**
 * Dynamically derives the share URL from the browser location at share time
 * (with zero hardcoded URLs). Strips query parameters and hash fragments.
 */
export function detectShareUrl(loc?: LocationLike): ShareUrlInfo {
  const resolved: LocationLike | null =
    loc ??
    (typeof window !== 'undefined' && window.location
      ? {
          origin: window.location.origin,
          pathname: window.location.pathname,
          href: window.location.href,
          hostname: window.location.hostname,
          host: window.location.host,
        }
      : null);

  if (!resolved) {
    return {
      shareUrl: null,
      linkedInTargetUrl: '',
      watermarkHost: '',
      isInternalPreview: true,
    };
  }

  const isInternalPreview = isInternalPreviewHost(resolved.hostname);
  const cleanUrl = `${resolved.origin}${resolved.pathname}`;
  const shareUrl = isInternalPreview ? null : cleanUrl;
  const linkedInTargetUrl = isInternalPreview ? resolved.href : cleanUrl;

  return {
    shareUrl,
    linkedInTargetUrl,
    // Keep screenshots & PNGs clean on localhost / ais-dev-* temporary preview hosts
    watermarkHost: isInternalPreview ? 'HL7 LiveLab' : resolved.host,
    isInternalPreview,
  };
}

export function buildLinkedInShareUrl(targetUrl: string): string {
  return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(targetUrl)}`;
}

export function getReadinessBadges(
  missions: Mission[],
  completedIds: string[]
): ReadinessBadge[] {
  const specs: Array<{ id: ReadinessBadge['id']; label: string }> = [
    { id: 'v28', label: 'v2.8 Ready' },
    { id: 'fhir-r4', label: 'FHIR R4 Ready' },
    { id: 'job-ready', label: 'Job-Ready' },
  ];

  return specs.map((spec) => {
    const group = missions.filter((m) => m.certPack === spec.id);
    const done = group.filter((m) => completedIds.includes(m.id)).length;
    return {
      id: spec.id,
      label: spec.label,
      done,
      total: group.length,
      earned: group.length > 0 && done === group.length,
    };
  });
}

export function getTrackSummaries(
  missions: Mission[],
  completedIds: string[]
): TrackSummary[] {
  const specs: Array<{ id: TrackSummary['id']; label: string }> = [
    { id: 'triage', label: 'Live Triage' },
    { id: 'builder', label: 'Pipe & Caret Builder' },
    { id: 'fhir', label: 'V2-to-FHIR Translator' },
    { id: 'cert', label: 'Cert Prep (v2.8 & FHIR)' },
    { id: 'analyst', label: 'Job-Ready Analyst' },
  ];

  return specs.map((s) => {
    const group = missions.filter((m) => m.track === s.id);
    const done = group.filter((m) => completedIds.includes(m.id)).length;
    return { id: s.id, label: s.label, done, total: group.length };
  });
}

export function formatLinkedInSummary(
  progress: UserProgress,
  missions: Mission[],
  shareUrl?: string | null
): string {
  const rank = getRankForXp(progress.xp);
  const accuracy = progress.totalAttempts > 0 ? `${getAccuracyPct(progress)}%` : 'N/A';
  const tracks = getTrackSummaries(missions, progress.completedMissionIds);
  const totalDone = progress.completedMissionIds.length;
  const totalMissions = missions.length;

  const trackLines = tracks
    .map((t) => `- ${t.label}: ${t.done}/${t.total} completed`)
    .join('\n');

  const pagerLine =
    (progress.dailyPagerClears ?? 0) > 0
      ? `\nDaily On-Call Pager drills cleared: ${progress.dailyPagerClears}`
      : '';

  const cleanName = (progress.displayName ?? '').trim();
  const headerLine = cleanName
    ? `${cleanName} is leveling up in clinical interoperability on HL7 LiveLab!`
    : `Leveling up in clinical interoperability on HL7 LiveLab!`;

  const lines = [
    headerLine,
    ``,
    `Rank: L${rank.level} — ${rank.title}`,
    `Total XP: ${progress.xp} XP | Streak: ${progress.streak} day${progress.streak === 1 ? '' : 's'} | Accuracy: ${accuracy}`,
    `Core Missions: ${totalDone}/${totalMissions} completed${pagerLine}`,
    ``,
    `Track Progress:`,
    trackLines,
    ``,
    `Practicing real-world HL7 v2.x (ADT, ORM, ORU, ACK) triage and FHIR R4 JSON mapping.`,
  ];

  if (shareUrl && shareUrl.trim().length > 0) {
    lines.push(`Try it live: ${shareUrl.trim()}`);
  }

  lines.push(`#HL7 #FHIR #HealthIT #HIM #ClinicalInteroperability`);
  return lines.join('\n');
}

/**
 * Selects a randomized Daily On-Call Pager triage mission (60s timed drill).
 * Prefers a mission different from `lastMissionId` so back-to-back runs feel fresh.
 */
export function pickDailyIncident<T extends { id: string; track: string }>(
  missions: T[],
  lastMissionId?: string | null,
  randomFn: () => number = Math.random
): T {
  const triagePool = missions.filter((m) => m.track === 'triage');
  const pool = triagePool.length > 0 ? triagePool : missions;
  const filtered =
    pool.length > 1 && lastMissionId
      ? pool.filter((m) => m.id !== lastMissionId)
      : pool;
  const idx = Math.min(filtered.length - 1, Math.floor(randomFn() * filtered.length));
  return filtered[Math.max(0, idx)];
}
