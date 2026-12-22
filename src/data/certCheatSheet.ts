export const V28_ESCAPE_SEQUENCES = [
  { seq: '\\F\\', char: '|', name: 'Field separator' },
  { seq: '\\S\\', char: '^', name: 'Component separator' },
  { seq: '\\T\\', char: '&', name: 'Subcomponent separator' },
  { seq: '\\R\\', char: '~', name: 'Repetition separator' },
  { seq: '\\E\\', char: '\\', name: 'Escape character' },
];

export const V28_NULL_SEMANTICS = [
  {
    token: '|""|',
    label: 'Explicit Null (Active Delete)',
    meaning: 'Two double-quotes instruct the receiving system to erase/clear the existing stored value.',
    tone: 'rose' as const,
  },
  {
    token: '||',
    label: 'Empty Field (No Change)',
    meaning: 'Zero characters between pipes mean "value omitted"—keep whatever is already on file.',
    tone: 'amber' as const,
  },
];

export const V28_ENHANCED_ACKS = [
  { code: 'CA', stage: 'Accept ACK', desc: 'Commit Accept — engine safely persisted the message.', tone: 'emerald' as const },
  { code: 'CE', stage: 'Accept ACK', desc: 'Commit Error — transport/syntax issue, retry later.', tone: 'amber' as const },
  { code: 'CR', stage: 'Accept ACK', desc: 'Commit Reject — malformed header/version/encoding.', tone: 'rose' as const },
  { code: 'AA', stage: 'App ACK', desc: 'Application Accept — EHR/LIS processed the event.', tone: 'emerald' as const },
  { code: 'AE', stage: 'App ACK', desc: 'Application Error — bad/missing data field.', tone: 'amber' as const },
  { code: 'AR', stage: 'App ACK', desc: 'Application Reject — structural rule/type mismatch.', tone: 'rose' as const },
];

export const V28_COMPOSITE_TYPES = [
  { code: 'CWE', name: 'Coded With Exceptions', pattern: 'ID^Text^System^AltID' },
  { code: 'XPN', name: 'Extended Person Name', pattern: 'Family^Given^Middle^Suffix' },
  { code: 'XAD', name: 'Extended Address', pattern: 'Street^Other^City^State^Zip' },
  { code: 'DTM', name: 'Date/Time', pattern: 'YYYYMMDDHHMMSS' },
  { code: 'EI', name: 'Entity Identifier', pattern: 'ID^Namespace^UniversalID' },
  { code: 'HD', name: 'Hierarchic Designator', pattern: 'Namespace^UniversalID^Type' },
];

export const V28_BATCH_FRAMING = [
  { seg: 'FHS', role: 'File Header — starts the entire batch file transfer.' },
  { seg: 'BHS', role: 'Batch Header — wraps one logical group of messages.' },
  { seg: 'BTS', role: 'Batch Trailer — BTS-1 holds exact message count.' },
  { seg: 'FTS', role: 'File Trailer — FTS-1 holds exact batch count.' },
];

export const FHIR_EXAM_WEIGHTS = [
  { domain: 'Resource Model & Data Types', weight: '25–33%', pct: 33 },
  { domain: 'RESTful API Behavior & Search', weight: '19–33%', pct: 33 },
  { domain: 'Implementation & Terminology', weight: '19–29%', pct: 29 },
  { domain: 'Troubleshooting & Validation', weight: '13–19%', pct: 19 },
  { domain: 'Implementation Guides (IGs)', weight: '4–8%', pct: 8 },
];

export const FHIR_BINDING_STRENGTHS = [
  {
    level: 'required',
    rule: 'Must use an exact code from the ValueSet—no custom codes allowed.',
    tone: 'rose' as const,
  },
  {
    level: 'extensible',
    rule: 'Use the ValueSet when a concept fits; otherwise custom codes allowed.',
    tone: 'amber' as const,
  },
  {
    level: 'preferred',
    rule: 'Encouraged for interoperability, not strictly enforced by validator.',
    tone: 'cyan' as const,
  },
  {
    level: 'example',
    rule: 'Illustrative sample only; zero validation restriction.',
    tone: 'slate' as const,
  },
];

export const FHIR_HTTP_STATUS_CODES = [
  { code: '400', label: 'Bad Request', desc: 'Malformed JSON, invalid syntax, or unparseable query.', tone: 'amber' as const },
  { code: '401', label: 'Unauthorized', desc: 'Missing or expired OAuth2/SMART Bearer token.', tone: 'amber' as const },
  { code: '404', label: 'Not Found', desc: 'Resource ID or endpoint does not exist on server.', tone: 'slate' as const },
  { code: '409', label: 'Conflict', desc: 'Conditional create/version ETag conflict.', tone: 'rose' as const },
  { code: '422', label: 'Unprocessable Entity', desc: 'Valid JSON, but fails FHIR cardinality/binding rules.', tone: 'rose' as const },
];
