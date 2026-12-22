import type { RankInfo, UserProgress } from '../types/hl7';

export const STORAGE_KEY = 'hl7_livelab_progress_v1';

export const ANALYST_RANKS: RankInfo[] = [
  { level: 1, title: 'Message Watcher', minXp: 0, maxXp: 249, nextTitle: 'Queue Responder' },
  { level: 2, title: 'Queue Responder', minXp: 250, maxXp: 599, nextTitle: 'Feed Troubleshooter' },
  { level: 3, title: 'Feed Troubleshooter', minXp: 600, maxXp: 1049, nextTitle: 'Interface Specialist' },
  { level: 4, title: 'Interface Specialist', minXp: 1050, maxXp: 1599, nextTitle: 'Senior Interface Architect' },
  { level: 5, title: 'Senior Interface Architect', minXp: 1600, maxXp: null, nextTitle: null },
];

export function createDefaultProgress(): UserProgress {
  return {
    xp: 0,
    streak: 0,
    lastActiveDate: null,
    completedMissionIds: [],
    totalAttempts: 0,
    correctAttempts: 0,
    hintedMissionIds: [],
    soundEnabled: true,
    bestTimes: {},
    dailyPagerDate: null,
    dailyPagerClears: 0,
    roadmapCheckedIds: [],
    bookmarkedMissionIds: [],
    displayName: '',
  };
}

export function getRankForXp(xp: number): RankInfo {
  const safeXp = Math.max(0, xp);
  for (let i = ANALYST_RANKS.length - 1; i >= 0; i--) {
    if (safeXp >= ANALYST_RANKS[i].minXp) {
      return ANALYST_RANKS[i];
    }
  }
  return ANALYST_RANKS[0];
}

export function getRankProgressPct(xp: number): number {
  const rank = getRankForXp(xp);
  if (rank.maxXp === null) return 100;
  const span = rank.maxXp - rank.minXp + 1;
  const current = Math.max(0, xp - rank.minXp);
  return Math.min(100, Math.round((current / span) * 100));
}

export function getAccuracyPct(progress: Pick<UserProgress, 'totalAttempts' | 'correctAttempts'>): number {
  if (progress.totalAttempts <= 0) return 0;
  return Math.round((progress.correctAttempts / progress.totalAttempts) * 100);
}

export function formatLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getUpdatedStreak(
  currentStreak: number,
  lastActiveDate: string | null,
  todayKey: string = formatLocalDateKey()
): number {
  if (!lastActiveDate) return 1;
  if (lastActiveDate === todayKey) return Math.max(1, currentStreak);

  // Compute day difference using UTC midnight on parsed YYYY-MM-DD strings
  const [y1, m1, d1] = lastActiveDate.split('-').map(Number);
  const [y2, m2, d2] = todayKey.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  const diffDays = Math.round((t2 - t1) / 86_400_000);

  if (diffDays === 1) return currentStreak + 1;
  if (diffDays > 1) return 1;
  return Math.max(1, currentStreak);
}

export function applyHintPenalty(
  progress: UserProgress,
  missionId: string,
  hintCost: number
): UserProgress {
  if (progress.hintedMissionIds.includes(missionId)) {
    return progress;
  }
  return {
    ...progress,
    xp: Math.max(0, progress.xp - hintCost),
    hintedMissionIds: [...progress.hintedMissionIds, missionId],
  };
}

export function recordAttempt(
  progress: UserProgress,
  isCorrect: boolean
): UserProgress {
  return {
    ...progress,
    totalAttempts: progress.totalAttempts + 1,
    correctAttempts: progress.correctAttempts + (isCorrect ? 1 : 0),
  };
}

export function completeMission(
  progress: UserProgress,
  missionId: string,
  xpReward: number,
  elapsedSeconds: number,
  todayKey: string = formatLocalDateKey()
): { next: UserProgress; awardedXp: number; leveledUp: boolean; isMilestoneStreak: boolean } {
  const alreadyCompleted = progress.completedMissionIds.includes(missionId);
  const awardedXp = alreadyCompleted ? 0 : xpReward;
  const prevLevel = getRankForXp(progress.xp).level;
  const nextXp = progress.xp + awardedXp;
  const nextLevel = getRankForXp(nextXp).level;
  const nextStreak = getUpdatedStreak(progress.streak, progress.lastActiveDate, todayKey);
  const isNewStreakIncrement = nextStreak > progress.streak;

  const prevBest = progress.bestTimes[missionId];
  const nextBestTimes = { ...progress.bestTimes };
  if (elapsedSeconds > 0 && (prevBest === undefined || elapsedSeconds < prevBest)) {
    nextBestTimes[missionId] = Math.round(elapsedSeconds);
  }

  const next: UserProgress = {
    ...progress,
    xp: nextXp,
    streak: nextStreak,
    lastActiveDate: todayKey,
    completedMissionIds: alreadyCompleted
      ? progress.completedMissionIds
      : [...progress.completedMissionIds, missionId],
    bestTimes: nextBestTimes,
  };

  return {
    next,
    awardedXp,
    leveledUp: nextLevel > prevLevel,
    isMilestoneStreak: isNewStreakIncrement && nextStreak > 0 && nextStreak % 3 === 0,
  };
}

export const DAILY_PAGER_XP_BONUS = 75;

export function completeDailyPager(
  progress: UserProgress,
  missionId: string,
  elapsedSeconds: number,
  todayKey: string = formatLocalDateKey()
): { next: UserProgress; awardedXp: number; leveledUp: boolean; isMilestoneStreak: boolean } {
  const alreadyCompletedToday = progress.dailyPagerDate === todayKey;
  const awardedXp = alreadyCompletedToday ? 25 : DAILY_PAGER_XP_BONUS;
  const prevLevel = getRankForXp(progress.xp).level;
  const nextXp = progress.xp + awardedXp;
  const nextLevel = getRankForXp(nextXp).level;
  const nextStreak = getUpdatedStreak(progress.streak, progress.lastActiveDate, todayKey);
  const isNewStreakIncrement = nextStreak > progress.streak;

  const nextBestTimes = { ...progress.bestTimes };
  const prevBest = nextBestTimes[missionId];
  if (elapsedSeconds > 0 && (prevBest === undefined || elapsedSeconds < prevBest)) {
    nextBestTimes[missionId] = Math.round(elapsedSeconds);
  }

  const next: UserProgress = {
    ...progress,
    xp: nextXp,
    streak: nextStreak,
    lastActiveDate: todayKey,
    completedMissionIds: progress.completedMissionIds.includes(missionId)
      ? progress.completedMissionIds
      : [...progress.completedMissionIds, missionId],
    bestTimes: nextBestTimes,
    dailyPagerDate: todayKey,
    dailyPagerClears: (progress.dailyPagerClears ?? 0) + 1,
  };

  return {
    next,
    awardedXp,
    leveledUp: nextLevel > prevLevel,
    isMilestoneStreak: isNewStreakIncrement && nextStreak > 0 && nextStreak % 3 === 0,
  };
}

export function toggleRoadmapItem(
  progress: UserProgress,
  itemId: string
): UserProgress {
  const current = progress.roadmapCheckedIds ?? [];
  const exists = current.includes(itemId);
  return {
    ...progress,
    roadmapCheckedIds: exists
      ? current.filter((id) => id !== itemId)
      : [...current, itemId],
  };
}

export function toggleBookmarkMission(
  progress: UserProgress,
  missionId: string
): UserProgress {
  const current = progress.bookmarkedMissionIds ?? [];
  const exists = current.includes(missionId);
  return {
    ...progress,
    bookmarkedMissionIds: exists
      ? current.filter((id) => id !== missionId)
      : [...current, missionId],
  };
}

export function setDisplayName(
  progress: UserProgress,
  displayName: string
): UserProgress {
  return {
    ...progress,
    displayName: displayName.slice(0, 40),
  };
}

export function loadProgress(): UserProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    return {
      xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? parsed.xp : 0,
      streak: typeof parsed.streak === 'number' && Number.isFinite(parsed.streak) ? parsed.streak : 0,
      lastActiveDate: typeof parsed.lastActiveDate === 'string' ? parsed.lastActiveDate : null,
      completedMissionIds: Array.isArray(parsed.completedMissionIds) ? parsed.completedMissionIds : [],
      totalAttempts: typeof parsed.totalAttempts === 'number' ? parsed.totalAttempts : 0,
      correctAttempts: typeof parsed.correctAttempts === 'number' ? parsed.correctAttempts : 0,
      hintedMissionIds: Array.isArray(parsed.hintedMissionIds) ? parsed.hintedMissionIds : [],
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      bestTimes: parsed.bestTimes && typeof parsed.bestTimes === 'object' ? parsed.bestTimes : {},
      dailyPagerDate: typeof parsed.dailyPagerDate === 'string' ? parsed.dailyPagerDate : null,
      dailyPagerClears:
        typeof parsed.dailyPagerClears === 'number' && Number.isFinite(parsed.dailyPagerClears)
          ? parsed.dailyPagerClears
          : 0,
      roadmapCheckedIds: Array.isArray(parsed.roadmapCheckedIds)
        ? parsed.roadmapCheckedIds
        : [],
      bookmarkedMissionIds: Array.isArray(parsed.bookmarkedMissionIds)
        ? parsed.bookmarkedMissionIds
        : [],
      displayName: typeof parsed.displayName === 'string' ? parsed.displayName.slice(0, 40) : '',
    };
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors in restricted contexts
  }
}
