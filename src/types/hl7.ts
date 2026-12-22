export type TrackId = 'triage' | 'builder' | 'fhir' | 'cert' | 'analyst';

export type Difficulty = 'Starter' | 'Analyst' | 'Critical';

export type PipelineStatus = 'idle' | 'flowing' | 'ack' | 'nak-ae' | 'nak-ar';

export type DelimiterChar = '|' | '^' | '~' | '\\' | '&';

export interface ParsedField {
  index: number; // 1-based HL7 field number (e.g. MSH-1, PID-3)
  code: string;  // e.g. "PID-3"
  raw: string;
  components: string[];
  isEncodingChars?: boolean;
}

export interface ParsedSegment {
  id: string;     // e.g. "MSH", "PID", "OBX"
  lineIndex: number;
  raw: string;
  fields: ParsedField[];
}

export interface FieldSpec {
  code: string;
  name: string;
  shortDesc: string;
  himTip: string;
  example?: string;
  dataType?: string;
}

export interface SegmentSpec {
  id: string;
  name: string;
  accent: 'cyan' | 'emerald' | 'amber' | 'rose' | 'sky' | 'violet';
  summary: string;
  himContext: string;
}

export interface PipelineNodeDef {
  id: string;
  label: string;
  sublabel: string;
  role: 'source' | 'engine' | 'ehr' | 'downstream';
}

export interface BaseMission {
  id: string;
  track: TrackId;
  /** Optional readiness pack tag for Share Rank Card badges */
  certPack?: 'v28' | 'fhir-r4' | 'job-ready';
  /** Optional marker for Senior Interface edge-case bonus scenarios */
  seniorBonus?: boolean;
  code: string;           // e.g. "ADT^A01"
  title: string;
  subtitle: string;       // 1-2 punchy lines for dashboard card
  brief: string;          // Live Mission Brief shown inside workspace
  difficulty: Difficulty;
  xpReward: number;
  hintCost: number;
  estimatedSeconds: number;
  pipelineNodes: PipelineNodeDef[];
  /** Node index (0-3) where the packet fails when broken */
  failureNodeIndex: number;
  hintText: string;
  xrayDebrief: {
    headline: string;
    whyItMatters: string;
    himBridge: string;
    specRule: string;
  };
}

export interface TriageOption {
  id: string;
  value: string;
  label: string;
  isCorrect: boolean;
  ackCode: 'AA' | 'AE' | 'AR';
  feedbackTitle: string;
  feedbackDetail: string;
  hospitalImpact: string;
}

export interface TriageMission extends BaseMission {
  track: 'triage';
  message: string;
  /** Field code that contains the defect (e.g., "PID-3", "MSH-9", "OBX-8") */
  brokenFieldCode: string;
  /** Optional secondary defect indicator for visual highlight */
  relatedFieldCodes?: string[];
  /** Prompt shown in the triage patch panel */
  patchPrompt: string;
  /** Incoming NAK error banner shown before fixing */
  initialNak: {
    code: 'AE' | 'AR';
    message: string;
    sourceSystem: string;
  };
  /** Pre-defined fix options (instant hands-on patching without typing syntax guesswork) */
  options: TriageOption[];
  /** Optional custom value validator so user can also type a custom fix directly */
  customInput?: {
    placeholder: string;
    validate: (val: string) => {
      ok: boolean;
      ackCode: 'AA' | 'AE' | 'AR';
      feedbackTitle: string;
      feedbackDetail: string;
    };
  };
}

export interface BuilderSlot {
  id: string;
  fieldCode: string;       // e.g. "PID-5"
  label: string;           // e.g. "Patient Name (Last^First)"
  expectedValue: string;
  hint: string;
}

export interface BuilderToken {
  id: string;
  value: string;
  display: string;
  note?: string;
}

export interface BuilderMission extends BaseMission {
  track: 'builder';
  /** Template segment lines containing {{slot_id}} placeholders */
  templateLines: string[];
  clinicalFactSheet: Array<{ label: string; value: string }>;
  slots: BuilderSlot[];
  tokens: BuilderToken[];
}

export interface FhirMappingItem {
  id: string;
  v2FieldCode: string;     // e.g. "PID-5"
  v2Label: string;         // e.g. "Patient Name"
  v2SampleValue: string;   // e.g. "RIVERA^ELENA^M"
  correctFhirPath: string; // e.g. "Patient.name"
  explanation: string;
  cardinality?: string;
  terminologySystem?: string;
  terminologyNote?: string;
}

export interface FhirTargetOption {
  path: string;
  label: string;
  description: string;
  jsonKeys: string[]; // JSON line identifiers to highlight
}

export interface FhirMission extends BaseMission {
  track: 'fhir';
  resourceType: 'Patient' | 'Observation';
  sampleMessage: string;
  fhirJson: Record<string, unknown>;
  mappings: FhirMappingItem[];
  targetOptions: FhirTargetOption[];
}

export type ScenarioPayloadLang = 'hl7' | 'json' | 'js' | 'sql' | 'mllp' | 'spec';

export interface ScenarioOption extends TriageOption {
  /** Optional patched snippet displayed inside the payload card once chosen */
  patchedPayload?: string;
}

export interface ScenarioMission extends BaseMission {
  track: 'cert' | 'analyst';
  payloadTitle: string;
  payloadLang: ScenarioPayloadLang;
  payload: string;
  /** Optional structured rows rendered when payloadLang === 'spec' */
  specRows?: Array<{
    field: string;
    testEnv: string;
    prodEnv: string;
    mismatch?: boolean;
  }>;
  brokenFieldCode: string;
  patchPrompt: string;
  initialNak: {
    code: 'AE' | 'AR';
    message: string;
    sourceSystem: string;
  };
  controlId?: string;
  channelName?: string;
  options: ScenarioOption[];
}

export type Mission =
  | TriageMission
  | BuilderMission
  | FhirMission
  | ScenarioMission;

export interface RankInfo {
  level: number;
  title: string;
  minXp: number;
  maxXp: number | null;
  nextTitle: string | null;
}

export interface UserProgress {
  xp: number;
  streak: number;
  lastActiveDate: string | null; // YYYY-MM-DD
  completedMissionIds: string[];
  totalAttempts: number;
  correctAttempts: number;
  hintedMissionIds: string[];
  soundEnabled: boolean;
  bestTimes: Record<string, number>;
  dailyPagerDate?: string | null;
  dailyPagerClears?: number;
  roadmapCheckedIds?: string[];
  bookmarkedMissionIds?: string[];
  displayName?: string;
}

export interface DeepDiveData {
  dataTypeName: string;
  components: Array<{ slot: string; label: string; example: string }>;
  tableRef: string;
  tableCodes: Array<{ code: string; meaning: string }>;
  engineRule: {
    layer: string;
    title: string;
    summary: string;
    snippet: string;
  };
  interviewQa: {
    question: string;
    strongAnswer: string;
  };
}
