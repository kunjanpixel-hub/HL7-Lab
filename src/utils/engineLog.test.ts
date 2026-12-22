import assert from 'node:assert/strict';
import test from 'node:test';
import { MISSIONS } from '../data/missions';
import { buildEngineLogModel } from './engineLog';

test('buildEngineLogModel produces ERROR, NAK, ERR segment, and OPEN ticket before triage fix', () => {
  const mission = MISSIONS.find((m) => m.id === 'adt-a08-msh');
  assert.ok(mission);

  const model = buildEngineLogModel(mission, {
    solved: false,
    failedAttempts: 0,
  });

  assert.equal(model.status, 'ERROR');
  assert.equal(model.channelName, 'ADT_IN_EPIC');
  assert.equal(model.controlId, 'MSG90488');
  assert.equal(model.errorCount, 1);
  assert.equal(model.ackCode, 'AR');
  assert.match(model.mllpResponse.msaLine, /^MSA\|AR\|MSG90488\|/);
  assert.ok(model.mllpResponse.errLine);
  assert.match(model.mllpResponse.errLine, /^ERR\|\|MSH\^1\^7\|/);
  assert.equal(model.alertTicket.state, 'OPEN');
  assert.match(model.alertTicket.headline, /Channel ADT_IN_EPIC halted: 1 errored message/);
});

test('buildEngineLogModel flips cleanly to SENT, MSA|AA, zero ERR, and AUTO-RESOLVED after fix', () => {
  const mission = MISSIONS.find((m) => m.id === 'adt-a08-msh');
  assert.ok(mission);

  const model = buildEngineLogModel(mission, {
    solved: true,
    ackCode: 'AA',
    failedAttempts: 1,
    statusText: 'Timestamp Validated — Engine Parsed MSH-7',
  });

  assert.equal(model.status, 'SENT');
  assert.equal(model.errorCount, 0);
  assert.equal(model.ackCode, 'AA');
  assert.match(model.mllpResponse.msaLine, /^MSA\|AA\|MSG90488\|/);
  assert.equal(model.mllpResponse.errLine, null);
  assert.equal(model.alertTicket.state, 'AUTO-RESOLVED');
  assert.ok(model.alertTicket.resolutionNote);
});

test('buildEngineLogModel reads MSA-2 for ACK missions and increments error count on failed retries', () => {
  const ackMission = MISSIONS.find((m) => m.id === 'ack-a01-msa');
  assert.ok(ackMission);

  const model = buildEngineLogModel(ackMission, {
    solved: false,
    ackCode: 'AR',
    failedAttempts: 3,
    statusText: 'Retry Loop Created',
  });

  assert.equal(model.controlId, 'MSG90844');
  assert.equal(model.errorCount, 3);
  assert.equal(model.alertTicket.priority, 'Priority 1');
  assert.match(model.alertTicket.headline, /3 errored messages/);
});

test('buildEngineLogModel starts Builder & FHIR missions in QUEUED/MONITORING then transitions to ERROR or SENT', () => {
  const builderMission = MISSIONS.find((m) => m.id === 'build-adt-a01');
  assert.ok(builderMission);

  const queued = buildEngineLogModel(builderMission, { solved: false, failedAttempts: 0 });
  assert.equal(queued.status, 'QUEUED');
  assert.equal(queued.errorCount, 0);
  assert.equal(queued.alertTicket.state, 'MONITORING');

  const failed = buildEngineLogModel(builderMission, {
    solved: false,
    ackCode: 'AE',
    failedAttempts: 1,
    statusText: 'Mismatch in PID-5',
  });
  assert.equal(failed.status, 'ERROR');
  assert.equal(failed.errorCount, 1);
  assert.ok(failed.mllpResponse.errLine);

  const fhirMission = MISSIONS.find((m) => m.id === 'fhir-observation');
  assert.ok(fhirMission);
  const fhirDone = buildEngineLogModel(fhirMission, {
    solved: true,
    ackCode: 'AA',
    failedAttempts: 0,
  });
  assert.equal(fhirDone.status, 'SENT');
  assert.equal(fhirDone.channelName, 'V2_TO_FHIR_OBS');
  assert.equal(fhirDone.alertTicket.state, 'AUTO-RESOLVED');
});
