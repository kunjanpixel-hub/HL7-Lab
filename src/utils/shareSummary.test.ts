import test from 'node:test';
import assert from 'node:assert/strict';
import { MISSIONS } from '../data/missions';
import { completeDailyPager, createDefaultProgress, setDisplayName } from './progress';
import {
  buildLinkedInShareUrl,
  detectShareUrl,
  formatLinkedInSummary,
  getReadinessBadges,
  getTrackSummaries,
  isInternalPreviewHost,
  pickDailyIncident,
} from './shareSummary';

test('isInternalPreviewHost detects localhost, loopback, .local, and temporary dev preview hosts', () => {
  assert.equal(isInternalPreviewHost('localhost'), true);
  assert.equal(isInternalPreviewHost('127.0.0.1'), true);
  assert.equal(isInternalPreviewHost('my-app.local'), true);
  assert.equal(isInternalPreviewHost('ais-dev-abc123.us-east1.run.app'), true);
  assert.equal(isInternalPreviewHost('hl7-livelab.com'), false);
  assert.equal(isInternalPreviewHost('ais-pre-abc123.us-east1.run.app'), false);
});

test('detectShareUrl strips query/hash for published URLs and keeps clean HL7 LiveLab watermark on internal hosts', () => {
  const published = detectShareUrl({
    origin: 'https://hl7-livelab.example.com',
    pathname: '/lab',
    href: 'https://hl7-livelab.example.com/lab?utm=test#section',
    hostname: 'hl7-livelab.example.com',
    host: 'hl7-livelab.example.com',
  });
  assert.equal(published.isInternalPreview, false);
  assert.equal(published.shareUrl, 'https://hl7-livelab.example.com/lab');
  assert.equal(published.linkedInTargetUrl, 'https://hl7-livelab.example.com/lab');
  assert.equal(published.watermarkHost, 'hl7-livelab.example.com');
  assert.equal(
    buildLinkedInShareUrl(published.linkedInTargetUrl),
    'https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fhl7-livelab.example.com%2Flab'
  );

  const local = detectShareUrl({
    origin: 'http://localhost:3000',
    pathname: '/',
    href: 'http://localhost:3000/?debug=1',
    hostname: 'localhost',
    host: 'localhost:3000',
  });
  assert.equal(local.isInternalPreview, true);
  assert.equal(local.shareUrl, null);
  assert.equal(local.linkedInTargetUrl, 'http://localhost:3000/?debug=1');
  assert.equal(local.watermarkHost, 'HL7 LiveLab');
});

test('pickDailyIncident picks triage missions and avoids repeating lastMissionId', () => {
  const first = pickDailyIncident(MISSIONS, null, () => 0);
  assert.equal(first.track, 'triage');
  const second = pickDailyIncident(MISSIONS, first.id, () => 0);
  assert.equal(second.track, 'triage');
  assert.notEqual(second.id, first.id);
});

test('getTrackSummaries, getReadinessBadges, and formatLinkedInSummary include accurate stats and optional live URL', () => {
  const v28Ids = MISSIONS.filter((m) => m.certPack === 'v28').map((m) => m.id);
  let p = createDefaultProgress();
  p = {
    ...p,
    xp: 640,
    streak: 4,
    totalAttempts: 10,
    correctAttempts: 9,
    completedMissionIds: ['adt-a01-mrn', 'build-adt-a01', 'fhir-patient', ...v28Ids],
    dailyPagerClears: 2,
  };

  const summaries = getTrackSummaries(MISSIONS, p.completedMissionIds);
  assert.deepEqual(
    summaries.map((s) => `${s.id}:${s.done}/${s.total}`),
    ['triage:1/6', 'builder:1/3', 'fhir:1/2', 'cert:4/8', 'analyst:0/8']
  );

  const badges = getReadinessBadges(MISSIONS, p.completedMissionIds);
  assert.deepEqual(
    badges.map((b) => `${b.id}:${b.done}/${b.total}:${b.earned}`),
    ['v28:4/4:true', 'fhir-r4:0/4:false', 'job-ready:0/8:false']
  );

  const textWithUrl = formatLinkedInSummary(p, MISSIONS, 'https://hl7-livelab.app/');
  assert.match(textWithUrl, /L3 — Feed Troubleshooter/);
  assert.match(textWithUrl, /640 XP/);
  assert.match(textWithUrl, /4 days/);
  assert.match(textWithUrl, /90%/);
  assert.match(textWithUrl, /7\/27 completed/);
  assert.match(textWithUrl, /Live Triage: 1\/6/);
  assert.match(textWithUrl, /Cert Prep \(v2\.8 & FHIR\): 4\/8/);
  assert.match(textWithUrl, /Job-Ready Analyst: 0\/8/);
  assert.match(textWithUrl, /Daily On-Call Pager drills cleared: 2/);
  assert.match(textWithUrl, /Try it live: https:\/\/hl7-livelab\.app\//);

  const textWithoutUrl = formatLinkedInSummary(p, MISSIONS, null);
  assert.doesNotMatch(textWithoutUrl, /Try it live:/);
});

test('completeDailyPager awards bonus XP, keeps streak alive, and increments clears', () => {
  const base = { ...createDefaultProgress(), xp: 200, streak: 3, lastActiveDate: '2026-12-18' };
  const first = completeDailyPager(base, 'oru-r01-obx', 24, '2026-12-19');
  assert.equal(first.awardedXp, 75);
  assert.equal(first.leveledUp, true);
  assert.equal(first.next.streak, 4);
  assert.equal(first.next.dailyPagerClears, 1);

  const repeatSameDay = completeDailyPager(first.next, 'adt-a08-msh', 19, '2026-12-19');
  assert.equal(repeatSameDay.awardedXp, 25);
  assert.equal(repeatSameDay.next.streak, 4);
  assert.equal(repeatSameDay.next.dailyPagerClears, 2);
});

test('setDisplayName caps length and personalizes formatLinkedInSummary', () => {
  const base = createDefaultProgress();
  const named = setDisplayName(base, 'Alex Rivera');
  assert.equal(named.displayName, 'Alex Rivera');
  const summary = formatLinkedInSummary(named, MISSIONS, null);
  assert.match(summary, /^Alex Rivera is leveling up in clinical interoperability on HL7 LiveLab!/);

  const tooLong = setDisplayName(base, 'A'.repeat(60));
  assert.equal(tooLong.displayName?.length, 40);
});
