import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyHintPenalty,
  completeMission,
  createDefaultProgress,
  getAccuracyPct,
  getRankForXp,
  getRankProgressPct,
  getUpdatedStreak,
  recordAttempt,
} from './progress';

test('getRankForXp promotes through L1 to L5 properly', () => {
  assert.equal(getRankForXp(0).level, 1);
  assert.equal(getRankForXp(0).title, 'Message Watcher');
  assert.equal(getRankForXp(250).level, 2);
  assert.equal(getRankForXp(600).level, 3);
  assert.equal(getRankForXp(1050).level, 4);
  assert.equal(getRankForXp(1600).level, 5);
  assert.equal(getRankForXp(2500).title, 'Senior Interface Architect');
  assert.equal(getRankProgressPct(1600), 100);
});

test('getUpdatedStreak increments consecutive days, keeps same day, resets gaps', () => {
  assert.equal(getUpdatedStreak(0, null, '2026-12-19'), 1);
  assert.equal(getUpdatedStreak(3, '2026-12-19', '2026-12-19'), 3);
  assert.equal(getUpdatedStreak(3, '2026-12-18', '2026-12-19'), 4);
  assert.equal(getUpdatedStreak(5, '2026-12-10', '2026-12-19'), 1);
});

test('applyHintPenalty deducts XP only once per mission and floors at 0', () => {
  const base = { ...createDefaultProgress(), xp: 100 };
  const afterFirst = applyHintPenalty(base, 'm1', 20);
  assert.equal(afterFirst.xp, 80);
  const afterSecond = applyHintPenalty(afterFirst, 'm1', 20);
  assert.equal(afterSecond.xp, 80);

  const lowXp = applyHintPenalty({ ...createDefaultProgress(), xp: 10 }, 'm2', 25);
  assert.equal(lowXp.xp, 0);
});

test('recordAttempt and completeMission update accuracy, XP, streak, and prevent double rewards', () => {
  let p = createDefaultProgress();
  p = recordAttempt(p, false);
  p = recordAttempt(p, true);
  assert.equal(getAccuracyPct(p), 50);

  const first = completeMission(p, 'adt-a01-mrn', 260, 18, '2026-12-19');
  assert.equal(first.awardedXp, 260);
  assert.equal(first.leveledUp, true);
  assert.equal(first.next.streak, 1);
  assert.equal(first.next.bestTimes['adt-a01-mrn'], 18);

  const repeat = completeMission(first.next, 'adt-a01-mrn', 260, 12, '2026-12-19');
  assert.equal(repeat.awardedXp, 0);
  assert.equal(repeat.next.xp, 260);
  assert.equal(repeat.next.bestTimes['adt-a01-mrn'], 12);
});
