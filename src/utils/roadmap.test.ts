import test from 'node:test';
import assert from 'node:assert/strict';
import { DEEP_DIVE_BY_MISSION } from '../data/deepDiveData';
import { MISSIONS, TRACK_META } from '../data/missions';
import { ROADMAP_SPRINTS } from '../data/roadmap';
import { buildEngineLogModel } from './engineLog';
import { getJsonBlockLineIndices, matchesMappingFieldCode } from './fhirHighlight';
import { createDefaultProgress, toggleBookmarkMission, toggleRoadmapItem } from './progress';
import { getRoadmapStats } from './roadmap';

test('MISSIONS totals 27 missions across 5 tracks with valid certPack and seniorBonus counts', () => {
  assert.equal(MISSIONS.length, 27);
  assert.equal(TRACK_META.triage.count, 6);
  assert.equal(TRACK_META.builder.count, 3);
  assert.equal(TRACK_META.fhir.count, 2);
  assert.equal(TRACK_META.cert.count, 8);
  assert.equal(TRACK_META.analyst.count, 8);
  assert.equal(MISSIONS.filter((m) => m.certPack === 'v28').length, 4);
  assert.equal(MISSIONS.filter((m) => m.certPack === 'fhir-r4').length, 4);
  assert.equal(MISSIONS.filter((m) => m.certPack === 'job-ready').length, 8);
  assert.equal(MISSIONS.filter((m) => m.seniorBonus).length, 3);
});

test('every single mission has a dedicated Analyst Deep Dive entry', () => {
  for (const m of MISSIONS) {
    const entry = DEEP_DIVE_BY_MISSION[m.id];
    assert.ok(entry, `Missing deep dive entry for ${m.id}`);
    assert.ok(entry.components.length >= 2);
    assert.ok(entry.tableCodes.length >= 2);
    assert.ok(entry.interviewQa.question.length > 10);
    assert.ok(entry.interviewQa.strongAnswer.length > 20);
  }
});

test('getRoadmapStats, toggleRoadmapItem, and toggleBookmarkMission update state cleanly', () => {
  const sprint1Ids = ROADMAP_SPRINTS[0].items.map((i) => i.id);
  const allIds = ROADMAP_SPRINTS.flatMap((s) => s.items.map((i) => i.id));

  const empty = getRoadmapStats([]);
  assert.equal(empty.overallPct, 0);
  assert.equal(empty.currentSprint.number, 1);
  assert.equal(empty.allComplete, false);

  const sprint1Done = getRoadmapStats(sprint1Ids);
  assert.equal(sprint1Done.sprints[0].isComplete, true);
  assert.equal(sprint1Done.currentSprint.number, 2);
  assert.equal(sprint1Done.completedItems, sprint1Ids.length);

  const finished = getRoadmapStats(allIds);
  assert.equal(finished.overallPct, 100);
  assert.equal(finished.allComplete, true);
  assert.equal(finished.currentSprint.number, 4);

  const p0 = createDefaultProgress();
  const p1 = toggleRoadmapItem(p0, sprint1Ids[0]);
  assert.deepEqual(p1.roadmapCheckedIds, [sprint1Ids[0]]);
  const p2 = toggleRoadmapItem(p1, sprint1Ids[0]);
  assert.deepEqual(p2.roadmapCheckedIds, []);

  const b1 = toggleBookmarkMission(p0, 'senior-adt-a40-merge');
  assert.deepEqual(b1.bookmarkedMissionIds, ['senior-adt-a40-merge']);
  const b2 = toggleBookmarkMission(b1, 'senior-adt-a40-merge');
  assert.deepEqual(b2.bookmarkedMissionIds, []);
});

test('getJsonBlockLineIndices highlights full multi-line FHIR objects and arrays', () => {
  const sample = JSON.stringify(
    {
      resourceType: 'Patient',
      name: [{ family: 'Rivera', given: ['Elena'] }],
      birthDate: '1984-07-12',
    },
    null,
    2
  ).split('\n');

  const nameLines = getJsonBlockLineIndices(sample, ['name']);
  assert.ok(nameLines.size >= 4);
  const dobLines = getJsonBlockLineIndices(sample, ['birthDate']);
  assert.equal(dobLines.size, 1);

  assert.equal(matchesMappingFieldCode('OBX-5 & OBX-6', 'OBX-5'), true);
  assert.equal(matchesMappingFieldCode('OBX-5 & OBX-6', 'OBX-6'), true);
  assert.equal(matchesMappingFieldCode('OBX-5 & OBX-6', 'OBX-8'), false);
});

test('buildEngineLogModel produces realistic ERROR -> SENT state for cert and analyst missions', () => {
  const certMission = MISSIONS.find((m) => m.track === 'cert');
  const analystMission = MISSIONS.find((m) => m.id === 'senior-adt-a40-merge');
  assert.ok(certMission && analystMission);

  for (const m of [certMission, analystMission]) {
    const errModel = buildEngineLogModel(m, { solved: false, failedAttempts: 0 });
    assert.equal(errModel.status, 'ERROR');
    assert.equal(errModel.errorCount, 1);
    assert.equal(errModel.alertTicket.state, 'OPEN');
    assert.ok(
      errModel.mllpResponse.msaLine.includes('MSA|AR|') ||
        errModel.mllpResponse.msaLine.includes('MSA|AE|')
    );

    const okModel = buildEngineLogModel(m, { solved: true, failedAttempts: 0 });
    assert.equal(okModel.status, 'SENT');
    assert.equal(okModel.errorCount, 0);
    assert.equal(okModel.alertTicket.state, 'AUTO-RESOLVED');
    assert.ok(okModel.mllpResponse.msaLine.includes('MSA|AA|'));
  }
});
