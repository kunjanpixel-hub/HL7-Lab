import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assembleBuilderMessage,
  getFieldValue,
  isHL7Delimiter,
  isValidHL7Timestamp,
  parseHL7Message,
  patchFieldValue,
} from './hl7Parser';

const SAMPLE_ADT = [
  'MSH|^~\\&|EPIC_ADT|MERCY_MAIN|LAB_LIS|MERCY_MAIN|20261219174500||ADT^A01|MSG0042|P|2.5.1',
  'EVN|A01|20261219174458',
  'PID|1||904821^^^MERCY^MR||RIVERA^ELENA^M||19840712|F',
  'PV1|1|I|ED^TRAUMA1^A^MERCY||||1487920114^CHEN^DAVID^R^^^NPI',
].join('\n');

test('parseHL7Message honors MSH-1 pipe and MSH-2 encoding characters', () => {
  const segments = parseHL7Message(SAMPLE_ADT);
  assert.equal(segments.length, 4);
  const msh = segments[0];
  assert.equal(msh.id, 'MSH');
  assert.equal(msh.fields.find((f) => f.code === 'MSH-1')?.raw, '|');
  assert.equal(msh.fields.find((f) => f.code === 'MSH-2')?.raw, '^~\\&');
  assert.equal(msh.fields.find((f) => f.code === 'MSH-3')?.raw, 'EPIC_ADT');
  assert.equal(msh.fields.find((f) => f.code === 'MSH-9')?.raw, 'ADT^A01');
  assert.deepEqual(msh.fields.find((f) => f.code === 'MSH-9')?.components, ['ADT', 'A01']);
  assert.equal(msh.fields.find((f) => f.code === 'MSH-10')?.raw, 'MSG0042');
  assert.equal(msh.fields.find((f) => f.code === 'MSH-12')?.raw, '2.5.1');
});

test('parseHL7Message parses PID and PV1 components accurately', () => {
  assert.equal(getFieldValue(SAMPLE_ADT, 'PID-3'), '904821^^^MERCY^MR');
  assert.equal(getFieldValue(SAMPLE_ADT, 'PID-5'), 'RIVERA^ELENA^M');
  assert.equal(getFieldValue(SAMPLE_ADT, 'PV1-2'), 'I');
  assert.equal(getFieldValue(SAMPLE_ADT, 'PV1-7'), '1487920114^CHEN^DAVID^R^^^NPI');
});

test('patchFieldValue replaces MSH and PID fields without breaking alignment', () => {
  const patchedMsh = patchFieldValue(SAMPLE_ADT, 'MSH-9', 'ADT^A08');
  assert.equal(getFieldValue(patchedMsh, 'MSH-9'), 'ADT^A08');
  assert.equal(getFieldValue(patchedMsh, 'MSH-10'), 'MSG0042');

  const patchedPid = patchFieldValue(SAMPLE_ADT, 'PID-3', '774920^^^MERCY^MR');
  assert.equal(getFieldValue(patchedPid, 'PID-3'), '774920^^^MERCY^MR');
  assert.equal(getFieldValue(patchedPid, 'PID-5'), 'RIVERA^ELENA^M');
});

test('isValidHL7Timestamp validates strict YYYYMMDDHHMMSS and YYYYMMDD formats', () => {
  assert.equal(isValidHL7Timestamp('20261219174500'), true);
  assert.equal(isValidHL7Timestamp('2026-12-19 17:45:00'), false);
  assert.equal(isValidHL7Timestamp('12/19/2026'), false);
  assert.equal(isValidHL7Timestamp('20261319174500'), false); // invalid month
  assert.equal(isValidHL7Timestamp('19840712', true), true);
  assert.equal(isValidHL7Timestamp('1984-07-12', true), false);
});

test('isHL7Delimiter and assembleBuilderMessage work correctly', () => {
  assert.equal(isHL7Delimiter('|'), true);
  assert.equal(isHL7Delimiter('^'), true);
  assert.equal(isHL7Delimiter('~'), true);
  assert.equal(isHL7Delimiter('\\'), true);
  assert.equal(isHL7Delimiter('&'), true);
  assert.equal(isHL7Delimiter('A'), false);

  const built = assembleBuilderMessage(
    ['PID|1||{{mrn}}||{{name}}'],
    { mrn: '802114^^^MERCY^MR', name: 'KIM^HANNAH' }
  );
  assert.equal(built, 'PID|1||802114^^^MERCY^MR||KIM^HANNAH');
});

import { MISSIONS } from '../data/missions';

test('all triage missions have mathematically exact HL7 v2 field pipe alignments', () => {
  const byId = (id: string) => {
    const m = MISSIONS.find((x) => x.id === id);
    assert.ok(m && m.track === 'triage', `Missing triage mission ${id}`);
    return m.message;
  };

  // ADT^A01: missing PID-3
  const a01 = byId('adt-a01-mrn');
  assert.equal(getFieldValue(a01, 'PID-3'), '');
  assert.equal(getFieldValue(a01, 'PID-5'), 'RIVERA^ELENA^M');
  assert.equal(getFieldValue(a01, 'PID-7'), '19840712');
  assert.equal(getFieldValue(a01, 'PID-8'), 'F');
  assert.equal(getFieldValue(a01, 'PID-18'), 'FIN882104');
  assert.equal(getFieldValue(a01, 'PV1-7'), '1487920114^CHEN^DAVID^R^^^NPI');
  assert.equal(getFieldValue(a01, 'PV1-19'), 'CSN9940218');

  // ADT^A08: malformed MSH-7 & wrong MSH-9
  const a08 = byId('adt-a08-msh');
  assert.equal(getFieldValue(a08, 'MSH-7'), '2026-12-19 17:45');
  assert.equal(getFieldValue(a08, 'MSH-9'), 'ADT^A01');
  assert.equal(getFieldValue(a08, 'EVN-1'), 'A08');
  assert.equal(getFieldValue(a08, 'PV1-19'), 'CSN8829104');

  // ADT^A04: bad PV1-7 provider
  const a04 = byId('adt-a04-pv1');
  assert.equal(getFieldValue(a04, 'PV1-2'), 'O');
  assert.equal(getFieldValue(a04, 'PV1-7'), 'DR_SMITH_TEMP^SMITH^MARIA^J^^^LOCAL');
  assert.equal(getFieldValue(a04, 'PV1-19'), 'CSN7704129');

  // ORU^R01: OBX critical potassium
  const oru = byId('oru-r01-obx');
  assert.equal(getFieldValue(oru, 'OBR-4'), '2823-3^Potassium^LN');
  assert.equal(getFieldValue(oru, 'OBR-7'), '20261219172200');
  assert.equal(getFieldValue(oru, 'OBR-16'), '1487920114^CHEN^DAVID^R^^^NPI');
  assert.equal(getFieldValue(oru, 'OBR-25'), 'F');
  assert.equal(getFieldValue(oru, 'OBX-5'), '6.4');
  assert.equal(getFieldValue(oru, 'OBX-6'), 'mmol/L');
  assert.equal(getFieldValue(oru, 'OBX-7'), '3.5-5.0');
  assert.equal(getFieldValue(oru, 'OBX-8'), 'N');
  assert.equal(getFieldValue(oru, 'OBX-11'), 'F');

  // ORM^O01: missing ORC-2
  const orm = byId('orm-o01-orc');
  assert.equal(getFieldValue(orm, 'PV1-19'), 'CSN9941022');
  assert.equal(getFieldValue(orm, 'ORC-1'), 'NW');
  assert.equal(getFieldValue(orm, 'ORC-2'), '');
  assert.equal(getFieldValue(orm, 'ORC-5'), 'IP');
  assert.equal(getFieldValue(orm, 'ORC-9'), '20261219173058');
  assert.equal(getFieldValue(orm, 'ORC-12'), '1932450188^PATEL^ANITA^S^^^NPI');
  assert.equal(getFieldValue(orm, 'OBR-2'), 'ORD88304^EHR');
  assert.equal(getFieldValue(orm, 'OBR-4'), '71260^CT CHEST W CONTRAST^CPT');
  assert.equal(getFieldValue(orm, 'OBR-16'), '1932450188^PATEL^ANITA^S^^^NPI');

  // ACK^A01: MSA-1, MSA-2, MSA-3
  const ack = byId('ack-a01-msa');
  assert.equal(getFieldValue(ack, 'MSA-1'), 'AR');
  assert.equal(getFieldValue(ack, 'MSA-2'), 'MSG90844');
});
