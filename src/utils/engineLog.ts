import type { Mission } from '../types/hl7';
import { getFieldValue } from './hl7Parser';

export type EngineQueueStatus = 'ERROR' | 'QUEUED' | 'SENT';
export type AlertTicketState = 'OPEN' | 'MONITORING' | 'AUTO-RESOLVED';

export interface EngineAttemptState {
  solved: boolean;
  /** Latest ACK code returned after an attempt (or initial NAK for triage) */
  ackCode?: 'AA' | 'AE' | 'AR';
  /** Latest error/success message from the engine or receiving system */
  statusText?: string;
  /** Number of failed attempts recorded in this session */
  failedAttempts: number;
  /** Optional live HL7 payload string (patched message, assembled builder text, or v2 sample) */
  liveMessage?: string;
  /** Optional field code that triggered the latest error */
  errorFieldCode?: string;
}

export interface EngineLogModel {
  status: EngineQueueStatus;
  timestamp: string;
  channelName: string;
  connectorName: string;
  portLabel: string;
  sourceSystem: string;
  destinationSystem: string;
  controlId: string;
  errorCount: number;
  ackCode: 'AA' | 'AE' | 'AR';
  mllpResponse: {
    mshLine: string;
    msaLine: string;
    errLine: string | null;
    rawBlock: string;
  };
  alertTicket: {
    ticketId: string;
    priority: 'Priority 1' | 'Priority 2' | 'Priority 3';
    state: AlertTicketState;
    source: string;
    headline: string;
    detail: string;
    resolutionNote: string | null;
  };
}

function hashTicketDigits(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) % 900000;
  }
  return String(100000 + Math.abs(hash)).padStart(6, '0');
}

function formatHl7Timestamp(raw: string | null): string {
  if (!raw) return '2026-12-19 17:45:00';
  const cleaned = raw.trim();
  if (/^\d{14}$/.test(cleaned)) {
    return `${cleaned.slice(0, 4)}-${cleaned.slice(4, 6)}-${cleaned.slice(6, 8)} ${cleaned.slice(8, 10)}:${cleaned.slice(10, 12)}:${cleaned.slice(12, 14)}`;
  }
  if (/^\d{8}$/.test(cleaned)) {
    return `${cleaned.slice(0, 4)}-${cleaned.slice(4, 6)}-${cleaned.slice(6, 8)} 00:00:00`;
  }
  return cleaned;
}

function toCompactHl7Now(formattedTs: string): string {
  const digits = formattedTs.replace(/\D/g, '');
  if (digits.length >= 14) return digits.slice(0, 14);
  return '20261219174502';
}

function sanitizeHl7Text(text: string): string {
  return text.replace(/[\r\n|]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function toErrLocation(fieldCode: string): string {
  const match = fieldCode.match(/^([A-Z]{3})-(\d+)/);
  if (!match) return 'MSH^1^1';
  return `${match[1]}^1^${match[2]}`;
}

function deriveChannelMetadata(mission: Mission): {
  channelName: string;
  connectorName: string;
  portLabel: string;
  sourceSystem: string;
  destinationSystem: string;
} {
  if (mission.track === 'fhir') {
    return {
      channelName:
        mission.resourceType === 'Patient' ? 'V2_TO_FHIR_PATIENT' : 'V2_TO_FHIR_OBS',
      connectorName: 'FHIR R4 REST Sender',
      portLabel: 'HTTPS :443',
      sourceSystem: 'LEGACY_V2_PIPE',
      destinationSystem: 'FHIR_R4_API',
    };
  }

  if (mission.track === 'cert' || mission.track === 'analyst') {
    const isFhirPack = mission.certPack === 'fhir-r4';
    return {
      channelName: mission.channelName || (isFhirPack ? 'FHIR_R4_GATEWAY' : 'MIRTH_OPS_CHANNEL'),
      connectorName: isFhirPack
        ? 'FHIR R4 REST Sender'
        : mission.payloadLang === 'sql'
          ? 'Database Writer'
          : 'MLLP Listener',
      portLabel: isFhirPack ? 'HTTPS :443' : mission.payloadLang === 'sql' ? 'SQL :5432' : 'TCP :6661',
      sourceSystem: isFhirPack ? 'POSTMAN_CLIENT' : 'EPIC_PROD',
      destinationSystem: mission.initialNak.sourceSystem.toUpperCase().replace(/\s+/g, '_'),
    };
  }

  const rawMsg =
    mission.track === 'triage'
      ? mission.message
      : mission.track === 'builder'
        ? mission.templateLines.join('\n')
        : '';
  const sendApp = getFieldValue(rawMsg, 'MSH-3') || 'EPIC_ADT';
  const recvApp = getFieldValue(rawMsg, 'MSH-5') || 'MIRTH_ENGINE';

  if (mission.code.startsWith('ADT')) {
    if (recvApp.includes('MMODAL')) {
      return {
        channelName: 'ADT_OUT_MMODAL',
        connectorName: 'TCP Sender (MLLP)',
        portLabel: 'TCP :6664',
        sourceSystem: sendApp,
        destinationSystem: recvApp,
      };
    }
    return {
      channelName: 'ADT_IN_EPIC',
      connectorName: 'MLLP Listener',
      portLabel: 'TCP :6661',
      sourceSystem: sendApp,
      destinationSystem: recvApp,
    };
  }

  if (mission.code.startsWith('ORU')) {
    return {
      channelName: 'ORU_IN_SUNQUEST',
      connectorName: 'MLLP Listener',
      portLabel: 'TCP :6662',
      sourceSystem: sendApp,
      destinationSystem: recvApp,
    };
  }

  if (mission.code.startsWith('ORM')) {
    return {
      channelName: 'ORM_OUT_SECTRA',
      connectorName: 'TCP Sender (MLLP)',
      portLabel: 'TCP :6663',
      sourceSystem: sendApp,
      destinationSystem: recvApp,
    };
  }

  if (mission.code.startsWith('ACK')) {
    return {
      channelName: 'ADT_OUT_SUNQUEST',
      connectorName: 'ACK Receiver (MLLP)',
      portLabel: 'TCP :6661',
      sourceSystem: 'EPIC_ADT',
      destinationSystem: 'SUNQUEST_LIS',
    };
  }

  return {
    channelName: 'HL7_CORE_ROUTER',
    connectorName: 'MLLP Listener',
    portLabel: 'TCP :6660',
    sourceSystem: sendApp,
    destinationSystem: recvApp,
  };
}

function deriveControlId(mission: Mission, liveMessage?: string): string {
  if (mission.track === 'cert' || mission.track === 'analyst') {
    return mission.controlId || `OPS-${mission.id.slice(-4).toUpperCase()}`;
  }

  const source =
    liveMessage ||
    (mission.track === 'triage'
      ? mission.message
      : mission.track === 'builder'
        ? mission.templateLines.join('\n')
        : mission.track === 'fhir'
          ? mission.sampleMessage
          : '');

  // For ACK missions, MSA-2 holds the original outbound message control ID that failed.
  if (mission.code.startsWith('ACK')) {
    const refId = getFieldValue(source, 'MSA-2');
    if (refId) return refId;
  }

  const msh10 = getFieldValue(source, 'MSH-10');
  if (msh10) return msh10;

  if (mission.track === 'fhir') {
    return mission.resourceType === 'Patient' ? 'FHR904821' : 'FHR906030';
  }
  return 'MSG90001';
}

function derivePriority(mission: Mission): 'Priority 1' | 'Priority 2' | 'Priority 3' {
  if (mission.difficulty === 'Critical') return 'Priority 1';
  if (mission.code.startsWith('ORM') || mission.id === 'adt-a01-mrn') return 'Priority 2';
  return 'Priority 3';
}

function deriveClerkBlindSpot(mission: Mission): string {
  switch (mission.id) {
    case 'adt-a01-mrn':
      return 'ED nurse unaware bloodwork registration stalled';
    case 'adt-a08-msh':
      return 'clerk unaware in EHR UI';
    case 'adt-a04-pv1':
      return 'clinic dictations silently queuing in HIM';
    case 'oru-r01-obx':
      return 'ICU pager silenced on critical K+ 6.4';
    case 'orm-o01-orc':
      return 'CT tech worklist missing STAT order';
    case 'ack-a01-msa':
      return 'FIFO queue paused behind AR reject';
    default:
      if (mission.track === 'builder') return 'awaiting valid outbound payload';
      return 'FHIR REST transform awaiting verified mappings';
  }
}

/**
 * Generates a realistic Mirth Connect queue row, raw TCP/IP MLLP ACK/NAK response,
 * and ServiceNow / Teams alert ticket for any mission and current attempt state.
 */
export function buildEngineLogModel(
  mission: Mission,
  attempt: EngineAttemptState
): EngineLogModel {
  const meta = deriveChannelMetadata(mission);
  const controlId = deriveControlId(mission, attempt.liveMessage);

  const rawTs =
    attempt.liveMessage
      ? getFieldValue(attempt.liveMessage, 'MSH-7')
      : mission.track === 'triage'
        ? getFieldValue(mission.message, 'MSH-7')
        : mission.track === 'builder'
          ? getFieldValue(mission.templateLines.join('\n'), 'MSH-7')
          : '20261219175012';

  const timestamp = formatHl7Timestamp(rawTs);
  const ackTs = toCompactHl7Now(timestamp);
  const trigger = mission.code.includes('^') ? mission.code.split('^')[1] : 'R01';
  const ackType = mission.code.startsWith('FHIR') ? 'ACK^R01' : `ACK^${trigger}`;

  const isSolved = attempt.solved;
  const hasTriageError =
    (mission.track === 'triage' || mission.track === 'cert' || mission.track === 'analyst') &&
    !isSolved;
  const hasFailedAttempt = attempt.failedAttempts > 0 && !isSolved;

  const status: EngineQueueStatus = isSolved
    ? 'SENT'
    : hasTriageError || hasFailedAttempt
      ? 'ERROR'
      : 'QUEUED';

  const ackCode: 'AA' | 'AE' | 'AR' = isSolved
    ? 'AA'
    : attempt.ackCode ??
      (mission.track === 'triage' || mission.track === 'cert' || mission.track === 'analyst'
        ? mission.initialNak.code
        : 'AA');

  const errorCount =
    status === 'SENT'
      ? 0
      : hasTriageError
        ? Math.max(1, attempt.failedAttempts)
        : attempt.failedAttempts;

  const fallbackErrorText =
    mission.track === 'triage' || mission.track === 'cert' || mission.track === 'analyst'
      ? mission.initialNak.message
      : attempt.statusText || 'Pending payload validation before transmission';

  const reasonText = sanitizeHl7Text(
    isSolved
      ? `Message accepted — ${controlId} processed cleanly`
      : attempt.statusText || fallbackErrorText
  );

  const errField =
    attempt.errorFieldCode ||
    (mission.track === 'triage' || mission.track === 'cert' || mission.track === 'analyst'
      ? mission.brokenFieldCode
      : 'MSH-9');

  const hl7ErrCode =
    ackCode === 'AR'
      ? '207^Application internal error^HL70357'
      : '101^Required field missing/invalid^HL70357';

  const mshLine = `MSH|^~\\&|${meta.destinationSystem}|MERCY_MAIN|${meta.sourceSystem}|MERCY_MAIN|${ackTs}||${ackType}|ACK${controlId.replace(/\D/g, '').slice(-5) || '77401'}|P|2.5.1`;
  const msaStatusToken = status === 'QUEUED' ? 'PENDING' : ackCode;
  const msaLine = `MSA|${msaStatusToken}|${controlId}|${reasonText}`;
  const errLine =
    status === 'ERROR'
      ? `ERR||${toErrLocation(errField)}|${hl7ErrCode}|E|||${reasonText}`
      : null;

  const rawBlock = [
    `<VT>${mshLine}`,
    msaLine,
    ...(errLine ? [errLine] : []),
    '<FS><CR>',
  ].join('\n');

  const priority = derivePriority(mission);
  const ticketId = `INC0${hashTicketDigits(`${mission.id}-${controlId}`)}`;
  const alertState: AlertTicketState = isSolved
    ? 'AUTO-RESOLVED'
    : status === 'ERROR'
      ? 'OPEN'
      : 'MONITORING';

  const countWord = `${errorCount} errored message${errorCount === 1 ? '' : 's'}`;
  const blindSpot = deriveClerkBlindSpot(mission);

  const headline = isSolved
    ? `${priority} — Channel ${meta.channelName} recovered: 0 errors remaining`
    : status === 'ERROR'
      ? `${priority} — Channel ${meta.channelName} halted: ${countWord} — ${blindSpot}`
      : `${priority} — Channel ${meta.channelName} standing by: ${blindSpot}`;

  const detail = isSolved
    ? `Fix verified via ACK (AA) on Control ID ${controlId}. Downstream queue resumed automatically.`
    : status === 'ERROR'
      ? `Last MLLP status: ${ackCode} from ${meta.destinationSystem}. ${reasonText}.`
      : `Build or map all required fields to dispatch ${controlId} over ${meta.connectorName}.`;

  const resolutionNote = isSolved
    ? `AUTO-RESOLVED · ACK (AA) confirmed · ${meta.channelName} queue drained`
    : null;

  return {
    status,
    timestamp,
    channelName: meta.channelName,
    connectorName: meta.connectorName,
    portLabel: meta.portLabel,
    sourceSystem: meta.sourceSystem,
    destinationSystem: meta.destinationSystem,
    controlId,
    errorCount,
    ackCode,
    mllpResponse: {
      mshLine,
      msaLine,
      errLine,
      rawBlock,
    },
    alertTicket: {
      ticketId,
      priority,
      state: alertState,
      source: 'ServiceNow · #ops-interfaces',
      headline,
      detail,
      resolutionNote,
    },
  };
}
