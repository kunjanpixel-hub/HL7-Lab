import type { DeepDiveData, Mission } from '../types/hl7';

export const DEEP_DIVE_BY_MISSION: Record<string, DeepDiveData> = {
  'adt-a01-mrn': {
    dataTypeName: 'CX — Extended Composite ID with Check Digit (PID-3)',
    components: [
      { slot: 'CX.1', label: 'ID Number', example: '904821' },
      { slot: 'CX.4', label: 'Assigning Authority', example: 'MERCY' },
      { slot: 'CX.5', label: 'Identifier Type', example: 'MR' },
    ],
    tableRef: 'HL70203 — Identifier Type',
    tableCodes: [
      { code: 'MR', meaning: 'Medical Record Number (enterprise patient ID)' },
      { code: 'AN', meaning: 'Account Number (visit/billing level, PID-18)' },
      { code: 'VN', meaning: 'Visit / Encounter Number (CSN, PV1-19)' },
      { code: 'PI', meaning: 'Patient Internal Identifier (system-specific)' },
    ],
    engineRule: {
      layer: 'Mirth Source Filter / Preprocessor',
      title: 'Block blank PID-3 before downstream fan-out',
      summary:
        'Reject missing MRNs at the inbound channel filter and return an immediate AE ACK so Registration fixes the chart before Lab/RIS stalls.',
      snippet: `if (!msg['PID']['PID.3']['PID.3.1'].toString().trim()) {\n  throw 'Missing PID-3.1 MRN — returning AE to EPIC_ADT';\n}`,
    },
    interviewQa: {
      question:
        'A hospital has duplicate charts after an interface go-live. How do you verify PID-3 vs. PID-18 is mapped correctly?',
      strongAnswer:
        'PID-3 (CX) carries the lifelong patient MRN plus assigning authority (CX.4) and ID type (CX.5=MR). PID-18 holds the encounter-specific billing account number. Mapping PID-18 into an MPI key forces a brand-new patient chart on every admission.',
    },
  },
  'adt-a08-msh': {
    dataTypeName: 'DTM / MSG — Timestamp & Message Type (MSH-7, MSH-9)',
    components: [
      { slot: 'DTM', label: 'Date/Time Format', example: 'YYYYMMDDHHMMSS' },
      { slot: 'MSG.1', label: 'Message Code', example: 'ADT' },
      { slot: 'MSG.2', label: 'Trigger Event', example: 'A08' },
    ],
    tableRef: 'HL70003 — Event Type',
    tableCodes: [
      { code: 'A01', meaning: 'Admit / Visit Notification (new inpatient)' },
      { code: 'A04', meaning: 'Register a Patient (outpatient / ED arrival)' },
      { code: 'A08', meaning: 'Update Patient Information (no new visit)' },
      { code: 'A40', meaning: 'Merge Patient — Patient Identifier List' },
    ],
    engineRule: {
      layer: 'Mirth JS Transformer Validation',
      title: 'Normalize punctuation & guard MSH-9 vs. EVN-1',
      summary:
        'Strip non-digit separators from timestamps only if the source schema is known, and alert whenever MSH-9.2 disagrees with EVN-1.',
      snippet: `var mshEvt = msg['MSH']['MSH.9']['MSH.9.2'].toString();\nvar evnEvt = msg['EVN']['EVN.1']['EVN.1.1'].toString();\nif (mshEvt !== evnEvt) logger.warn('Event mismatch: ' + mshEvt + ' vs ' + evnEvt);`,
    },
    interviewQa: {
      question:
        'Why is sending ADT^A01 instead of ADT^A08 for a phone-number update dangerous in an EHR or Lab interface?',
      strongAnswer:
        'Downstream systems treat A01 as a brand-new admission trigger, which can reopen discharged visits, duplicate bed assignments, or spawn unwanted standing orders—whereas A08 updates demographics in place on the existing encounter.',
    },
  },
  'adt-a04-pv1': {
    dataTypeName: 'XCN — Extended Composite ID Number & Name (PV1-7)',
    components: [
      { slot: 'XCN.1', label: 'Provider ID', example: '1679540321' },
      { slot: 'XCN.2', label: 'Family Name', example: 'SMITH' },
      { slot: 'XCN.3', label: 'Given Name', example: 'MARIA' },
      { slot: 'XCN.13', label: 'ID Type Code', example: 'NPI' },
    ],
    tableRef: 'HL70203 — Provider ID Type / HL70007 — Admission Type',
    tableCodes: [
      { code: 'NPI', meaning: 'National Provider Identifier (10-digit US key)' },
      { code: 'DEA', meaning: 'Drug Enforcement Admin prescriber number' },
      { code: 'UPIN', meaning: 'Legacy Medicare physician ID (retired)' },
      { code: 'EI', meaning: 'Local Employee Identifier (needs crosswalk)' },
    ],
    engineRule: {
      layer: 'Mirth Lookup Map / Crosswalk Transformer',
      title: 'Translate local aliases to canonical NPIs once in the engine',
      summary:
        'Maintain a centralized provider_xref lookup table in Mirth/Rhapsody so new doctors added upstream don’t silently fail dictation queues.',
      snippet: `var rawId = msg['PV1']['PV1.7']['PV1.7.1'].toString();\nvar npi = $g('provider_xref').get(rawId) || rawId;\nmsg['PV1']['PV1.7']['PV1.7.1'] = npi;`,
    },
    interviewQa: {
      question:
        'How do you reduce recurring provider-mismatch tickets between Epic and a transcription vendor like M*Modal?',
      strongAnswer:
        'Standardize on an immutable identifier like 10-digit NPI in PV1-7.1, automate nightly master-file sync or dictionary alerts before go-live, and monitor the interface queue for AE rejections tied to unmapped provider keys.',
    },
  },
  'oru-r01-obx': {
    dataTypeName: 'NM / CWE — Observation Value, Units & Flags (OBX-2..8)',
    components: [
      { slot: 'OBX-2', label: 'Value Type', example: 'NM' },
      { slot: 'OBX-3', label: 'LOINC CWE.1^CWE.2^CWE.3', example: '2823-3^Potassium^LN' },
      { slot: 'OBX-6', label: 'UCUM Units', example: 'mmol/L' },
      { slot: 'OBX-8', label: 'Abnormal Flag', example: 'HH' },
    ],
    tableRef: 'HL70078 — Abnormal Flags (Interpretation Codes)',
    tableCodes: [
      { code: 'HH', meaning: 'Critical High (panic value — immediate alert)' },
      { code: 'H', meaning: 'Above high normal limit' },
      { code: 'N', meaning: 'Normal (within reference interval)' },
      { code: 'L', meaning: 'Below low normal limit' },
      { code: 'LL', meaning: 'Critical Low (panic value — immediate alert)' },
    ],
    engineRule: {
      layer: 'Mirth Safety Audit Transformer',
      title: 'Never overwrite clinical flags — validate & escalate anomalies',
      summary:
        'Keep the Lab as source-of-truth for OBX-8, but add defensive monitoring that flags numeric OBX rows missing units (OBX-6) or final status (OBX-11).',
      snippet: `if (msg['OBX']['OBX.2'].toString() === 'NM' && !msg['OBX']['OBX.6'].toString()) {\n  logger.error('Missing UCUM units in OBX-6 for ' + msg['OBX']['OBX.3'].toString());\n}`,
    },
    interviewQa: {
      question:
        'Should an interface engine recalculate OBX-8 critical flags on its own if a lab result looks abnormal?',
      strongAnswer:
        'No—reference and panic ranges vary by patient age, sex, specimen, and analyzer calibration. The performing Lab (LIS) owns OBX-8; the engine should preserve it faithfully, verify OBX-6 units and OBX-11 status, and escalate missing/contradictory metadata immediately.',
    },
  },
  'orm-o01-orc': {
    dataTypeName: 'EI — Entity Identifier (ORC-2, OBR-2)',
    components: [
      { slot: 'ORC-1', label: 'Order Control', example: 'NW' },
      { slot: 'EI.1', label: 'Placer Order #', example: 'ORD88304' },
      { slot: 'EI.2', label: 'Namespace ID', example: 'EHR' },
    ],
    tableRef: 'HL70119 — Order Control Codes',
    tableCodes: [
      { code: 'NW', meaning: 'New order / service request' },
      { code: 'CA', meaning: 'Cancel order request (requires original ORC-2)' },
      { code: 'SC', meaning: 'Status changed (e.g., scheduled / in progress)' },
      { code: 'RE', meaning: 'Observations/performed service to follow (result)' },
    ],
    engineRule: {
      layer: 'Mirth Destination Filter & Cross-Check',
      title: 'Enforce ORC-2 === OBR-2 parity on outbound orders',
      summary:
        'Validate that every ORM^O01 carrying ORC-1=NW populates identical EI values in ORC-2 and OBR-2 before routing to Radiology RIS/PACS.',
      snippet: `var orc2 = msg['ORC']['ORC.2']['ORC.2.1'].toString();\nvar obr2 = msg['OBR']['OBR.2']['OBR.2.1'].toString();\nif (!orc2 || orc2 !== obr2) return false; // route to error queue`,
    },
    interviewQa: {
      question:
        'What is the difference between a Placer Order Number (ORC-2/OBR-2) and a Filler Order Number (ORC-3/OBR-3)?',
      strongAnswer:
        'The Placer ID is generated by the ordering EHR (CPOE) when the clinician signs the order. The Filler ID is generated by the performing system (Lab/RIS). Returning the exact Placer ID with every result (ORU) enables closed-loop order reconciliation.',
    },
  },
  'ack-a01-msa': {
    dataTypeName: 'MSA — Message Acknowledgment Segment',
    components: [
      { slot: 'MSA-1', label: 'Acknowledgment Code', example: 'AR' },
      { slot: 'MSA-2', label: 'Original MSH-10', example: 'MSG90844' },
      { slot: 'MSA-3', label: 'Text Message', example: 'Unsupported version' },
    ],
    tableRef: 'HL70008 / HL70357 — ACK Codes & Error Conditions',
    tableCodes: [
      { code: 'AA', meaning: 'Application Accept — processed successfully' },
      { code: 'AE', meaning: 'Application Error — fix bad data field & resend' },
      { code: 'AR', meaning: 'Application Reject — structural/header issue' },
      { code: '207', meaning: 'HL70357: Application internal error' },
    ],
    engineRule: {
      layer: 'Mirth Response Transformer / Retry Policy',
      title: 'Stop infinite retries on AR; retry only transient network/CE errors',
      summary:
        'Configure Mirth to queue and alert on AR/AE rather than blindly retrying every 5 seconds, preserving FIFO order while avoiding retry storms.',
      snippet: `// Response transformer check\nvar ack = msg['MSA']['MSA.1'].toString();\nif (ack === 'AR') responseStatus = ERROR; // halt auto-retry & page on-call`,
    },
    interviewQa: {
      question:
        'How does your troubleshooting response differ between an AE error and an AR rejection?',
      strongAnswer:
        'AE usually points to bad or missing content inside a specific field (like a missing MRN or unmapped code), so I inspect MSA-3/ERR-2 and fix the data or crosswalk. AR points to a structural or system-level rejection (like MSH-12 version mismatch or unsupported event), so retrying unchanged will fail until the header or interface config is corrected.',
    },
  },
  'build-adt-a01': {
    dataTypeName: 'XPN & CX — Person Name & Identifier Assembly',
    components: [
      { slot: 'XPN.1', label: 'Family (Last)', example: 'KIM' },
      { slot: 'XPN.2', label: 'Given (First)', example: 'HANNAH' },
      { slot: 'CX.1', label: 'MRN', example: '802114' },
      { slot: 'CX.4^CX.5', label: 'Authority^Type', example: 'MERCY^MR' },
    ],
    tableRef: 'HL70004 — Patient Class (PV1-2)',
    tableCodes: [
      { code: 'I', meaning: 'Inpatient (admitted to bed)' },
      { code: 'O', meaning: 'Outpatient (clinic/ambulatory)' },
      { code: 'E', meaning: 'Emergency (ED visit)' },
      { code: 'P', meaning: 'Preadmit (scheduled future stay)' },
    ],
    engineRule: {
      layer: 'Mirth Outbound Template Builder',
      title: 'Lock segment order and delimiter positions via schema',
      summary:
        'Use Mirth’s built-in HL7 v2.x message template so field indexes stay aligned automatically even when optional fields are blank.',
      snippet: `tmp['PID']['PID.5']['PID.5.1'] = lastName;\ntmp['PID']['PID.5']['PID.5.2'] = firstName;\ntmp['PV1']['PV1.2'] = 'E';`,
    },
    interviewQa: {
      question:
        'Why do HL7 v2 builders emphasize Family^Given order in PID-5 instead of writing full name as a single string?',
      strongAnswer:
        'Concatenating "Hannah Kim" into PID-5.1 breaks MPI search algorithms and name-phonetic matching across Epic, Cerner, and Lab systems. Keeping components strictly separated (XPN.1=Family, XPN.2=Given) guarantees deterministic indexing.',
    },
  },
  'build-orm-o01': {
    dataTypeName: 'CWE — Coded With Exceptions (OBR-4)',
    components: [
      { slot: 'CWE.1', label: 'Identifier Code', example: '71260' },
      { slot: 'CWE.2', label: 'Display Text', example: 'CT CHEST W CONTRAST' },
      { slot: 'CWE.3', label: 'Coding System', example: 'CPT' },
    ],
    tableRef: 'HL70396 — Coding System Abbreviations',
    tableCodes: [
      { code: 'CPT', meaning: 'CPT-4 Procedure Codes (Radiology / Surgery)' },
      { code: 'LN', meaning: 'LOINC (Lab & clinical observations)' },
      { code: 'SCT', meaning: 'SNOMED CT (Findings / Diagnoses)' },
      { code: 'L', meaning: 'Local site-defined code table' },
    ],
    engineRule: {
      layer: 'Mirth Order Dictionary Crosswalk',
      title: 'Always emit Code^Text^System in exact CWE order',
      summary:
        'Validate that OBR-4.1 is the machine-readable code (never the free-text description) and confirm OBR-4.3 declares the standard coding system.',
      snippet: `var code = msg['OBR']['OBR.4']['OBR.4.1'].toString();\nif (!/^\\d{5}$/.test(code)) logger.warn('Non-CPT code in OBR-4.1: ' + code);`,
    },
    interviewQa: {
      question:
        'What breaks downstream when a vendor swaps OBR-4.1 (code) and OBR-4.2 (description)?',
      strongAnswer:
        'RIS/PACS order mapping keys off OBR-4.1 plus OBR-4.3 (the coding system). Swapping description text into OBR-4.1 causes unknown-exam rejections, delays STAT scheduling, and breaks automated CPT charge capture.',
    },
  },
  'build-oru-r01': {
    dataTypeName: 'OBX — Result Value, Unit & Interpretation',
    components: [
      { slot: 'OBX-2', label: 'Value Type', example: 'NM' },
      { slot: 'OBX-3', label: 'CWE Test Code', example: '2823-3^Potassium^LN' },
      { slot: 'OBX-5', label: 'Observation Value', example: '6.4' },
      { slot: 'OBX-6', label: 'Units (UCUM)', example: 'mmol/L' },
    ],
    tableRef: 'HL70125 (Value Type) & HL70085 (Result Status)',
    tableCodes: [
      { code: 'NM', meaning: 'Numeric (enables EHR flowsheet graphing)' },
      { code: 'TX', meaning: 'Free-text narrative (non-graphable)' },
      { code: 'F', meaning: 'OBX-11: Final result (verified)' },
      { code: 'C', meaning: 'OBX-11: Corrected result (supersedes prior F)' },
    ],
    engineRule: {
      layer: 'Mirth Transformer Validation',
      title: 'Enforce NM + UCUM units + OBX-11 status trio',
      summary:
        'Check that numeric lab rows always include OBX-6 units and preserve OBX-11 correction flags (P/F/C) so amended results update the chart properly.',
      snippet: `var isNum = msg['OBX']['OBX.2'].toString() === 'NM';\nif (isNum && isNaN(Number(msg['OBX']['OBX.5'].toString()))) {\n  logger.warn('Non-numeric text inside OBX-2=NM field');\n}`,
    },
    interviewQa: {
      question:
        'Why does setting OBX-2 to TX instead of NM matter for an electrolyte like Potassium?',
      strongAnswer:
        'Setting OBX-2 to TX forces the EHR to treat "6.4" as text rather than a number—disabling trend graphs, delta-check alerts, and numeric clinical decision support rules that rely on quantitative comparisons.',
    },
  },
  'fhir-patient': {
    dataTypeName: 'FHIR R4 Patient — Identifier, HumanName, Date, Code',
    components: [
      { slot: 'identifier', label: '0..* Identifier[]', example: 'system + value' },
      { slot: 'name', label: '0..* HumanName[]', example: 'family + given[]' },
      { slot: 'birthDate', label: '0..1 date (ISO)', example: '1984-07-12' },
      { slot: 'gender', label: '0..1 code (required)', example: 'female' },
    ],
    tableRef: 'FHIR AdministrativeGender ValueSet (required binding)',
    tableCodes: [
      { code: 'male', meaning: 'Maps from HL7 v2 PID-8 = M' },
      { code: 'female', meaning: 'Maps from HL7 v2 PID-8 = F' },
      { code: 'other', meaning: 'Maps from HL7 v2 PID-8 = O' },
      { code: 'unknown', meaning: 'Maps from HL7 v2 PID-8 = U or blank' },
    ],
    engineRule: {
      layer: 'Mirth / Rhapsody V2-to-FHIR Mapper',
      title: 'Convert dates to ISO-8601 and lowercase gender codes strictly',
      summary:
        'Use a deterministic mapping function so compact v2 dates (YYYYMMDD) and uppercase codes (F/M) always satisfy FHIR required ValueSet bindings.',
      snippet: `var genderMap = { F: 'female', M: 'male', O: 'other', U: 'unknown' };\nfhir.gender = genderMap[pid8] || 'unknown';\nfhir.birthDate = dob.slice(0,4) + '-' + dob.slice(4,6) + '-' + dob.slice(6,8);`,
    },
    interviewQa: {
      question:
        'What are the top three transformations you must perform when converting HL7 v2 PID to FHIR R4 Patient?',
      strongAnswer:
        'Convert PID-3 repeats into Patient.identifier[] with explicit system URIs, split PID-5 (Family^Given^Middle) into HumanName family and given[], convert PID-7 dates from YYYYMMDD to ISO-8601 YYYY-MM-DD, and map PID-8 (F/M/O/U) to lowercase AdministrativeGender codes.',
    },
  },
  'fhir-observation': {
    dataTypeName: 'FHIR R4 Observation — CodeableConcept & Quantity',
    components: [
      { slot: 'code', label: '1..1 CodeableConcept', example: 'http://loinc.org | 2823-3' },
      { slot: 'valueQuantity', label: '0..1 Quantity (value[x])', example: '6.4 mmol/L' },
      { slot: 'referenceRange', label: '0..* BackboneElement', example: 'low: 3.5, high: 5.0' },
      { slot: 'interpretation', label: '0..* CodeableConcept[]', example: 'HH (Critical high)' },
    ],
    tableRef: 'v3-ObservationInterpretation & UCUM Units',
    tableCodes: [
      { code: 'HH', meaning: 'Critical high (panic value)' },
      { code: 'H / L', meaning: 'High / Low outside reference range' },
      { code: 'N', meaning: 'Normal' },
      { code: 'final', meaning: 'Observation.status (1..1, ?! modifier, from OBX-11=F)' },
    ],
    engineRule: {
      layer: 'Mirth / HAPI FHIR Transform Channel',
      title: 'Pair value + unit together and bind canonical http:// URIs',
      summary:
        'Parse numeric OBX-5 values with parseFloat() so valueQuantity.value is a JSON number (never a string), and attach http://loinc.org plus http://unitsofmeasure.org.',
      snippet: `obs.valueQuantity = {\n  value: parseFloat(obx5),\n  unit: obx6,\n  system: 'http://unitsofmeasure.org',\n  code: obx6\n};`,
    },
    interviewQa: {
      question:
        'Why is Observation.valueQuantity considered safer than HL7 v2’s separate OBX-5 and OBX-6 fields?',
      strongAnswer:
        'FHIR bundles the numeric value, display unit, and standardized UCUM code inside a single typed object (and enforces value[x] choice typing), making it much harder for a unit to get dropped or silently misinterpreted during downstream mapping.',
    },
  },
  'cert-v28-escape': {
    dataTypeName: 'TX / FT / ST — Delimiter Escaping Rules (HL7 v2.8 Ch. 2)',
    components: [
      { slot: 'MSH-1', label: 'Field Separator', example: '|' },
      { slot: 'MSH-2', label: 'Encoding Chars', example: '^~\\&' },
      { slot: 'Esc', label: 'Escape Wrapper', example: '\\F\\  \\S\\  \\T\\  \\R\\  \\E\\' },
    ],
    tableRef: 'HL7 v2.8 Special Escape Sequences',
    tableCodes: [
      { code: '\\F\\', meaning: 'Field separator (|)' },
      { code: '\\S\\', meaning: 'Component separator (^)' },
      { code: '\\T\\', meaning: 'Subcomponent separator (&)' },
      { code: '\\R\\', meaning: 'Repetition separator (~)' },
      { code: '\\E\\', meaning: 'Escape character (\\)' },
    ],
    engineRule: {
      layer: 'Mirth / Rhapsody Inbound Serializer',
      title: 'Escape user-entered free text at the source, never after splitting',
      summary:
        'Once a raw pipe enters OBX-5, parsers split the segment irrevocably. Configure the sending EHR to escape delimiters before MLLP serialization.',
      snippet: `function hl7Escape(str) {\n  return str.replace(/\\\\/g, '\\\\E\\\\').replace(/\\|/g, '\\\\F\\\\').replace(/&/g, '\\\\T\\\\');\n}`,
    },
    interviewQa: {
      question:
        'Why must you escape backslashes (\\E\\) BEFORE escaping pipes (\\F\\) when writing an HL7 escape helper?',
      strongAnswer:
        'If you replace pipes with \\F\\ first and then replace backslashes with \\E\\, you will double-escape the backslashes you just added and turn \\F\\ into \\E\\F\\E\\, corrupting the entire string.',
    },
  },
  'cert-v28-null': {
    dataTypeName: 'XAD / XTN — Active Null vs. Omitted Field Semantics',
    components: [
      { slot: '||', label: 'Empty Field', example: 'No update — retain existing' },
      { slot: '|""|', label: 'Explicit Null', example: 'Delete / clear existing value' },
      { slot: '|text|', label: 'Literal String', example: 'Stores the exact word (e.g. "NULL")' },
    ],
    tableRef: 'HL7 v2.8 Section 2.5.3 — Null / Empty Rules',
    tableCodes: [
      { code: '||', meaning: 'Not valued — leave receiving DB field unchanged' },
      { code: '|""|', meaning: 'Explicit delete — erase receiving DB field' },
      { code: '|NULL|', meaning: 'NOT special — literally saved as text "NULL"' },
    ],
    engineRule: {
      layer: 'Mirth Destination SQL / API Writer',
      title: 'Guard demographic deletes with explicit null checks',
      summary:
        'In SQL upsert transformers, branch explicitly between "" (skip column update) and \'""\' (SET col = NULL) so blank updates never wipe valid data.',
      snippet: `if (addr === '""') {\n  sqlUpdate('address = NULL');\n} else if (addr !== '') {\n  sqlUpdate('address = ?', [addr]);\n}`,
    },
    interviewQa: {
      question:
        'Explain the difference between sending ||, |""|, and |NULL| in an HL7 v2 ADT^A08 message.',
      strongAnswer:
        'Empty pipes (||) mean "not provided — keep whatever is already stored." Two double-quotes (|"") are HL7’s explicit delete signal telling the receiver to clear the stored value. Literal |NULL| has no special meaning and writes the word "NULL" into the patient’s chart.',
    },
  },
  'cert-v28-ack': {
    dataTypeName: 'Enhanced Mode ACK — Two-Stage Processing (MSH-15 / MSH-16)',
    components: [
      { slot: 'MSH-15', label: 'Accept ACK Condition', example: 'AL (Always) / NE / ER' },
      { slot: 'MSH-16', label: 'App ACK Condition', example: 'AL / NE / ER / SU' },
      { slot: 'ERR-2', label: 'Error Location', example: 'OBR^1^4' },
    ],
    tableRef: 'HL70155 (Accept/App Conditions) & HL70008 (Enhanced ACK Codes)',
    tableCodes: [
      { code: 'CA / CE / CR', meaning: 'Stage 1 Accept ACK (transport persistence)' },
      { code: 'AA / AE / AR', meaning: 'Stage 2 App ACK (business rule execution)' },
      { code: 'AL', meaning: 'Always send ACK at that stage' },
      { code: 'ER', meaning: 'Send ACK on Error / Reject condition only' },
    ],
    engineRule: {
      layer: 'Mirth / Rhapsody Asynchronous Routing',
      title: 'Separate transport durability from business rule queues',
      summary:
        'Enhanced ACK lets senders disconnect immediately after CA while downstream systems asynchronously validate and return AA/AE/AR using the original MSH-10.',
      snippet: `// Log both stages keyed by MSA-2 (original MSH-10)\nlogger.info('Stage=' + (code[0] === 'C' ? 'ACCEPT' : 'APP') + ' Code=' + code);`,
    },
    interviewQa: {
      question:
        'If an interface engine receives MSA|CA followed five seconds later by MSA|AE, did the network connection fail?',
      strongAnswer:
        'No—CA (Commit Accept) confirms the TCP/MLLP transport succeeded and the receiver persisted the message. The subsequent AE indicates a downstream application-level data error (located via ERR-2), not a network outage.',
    },
  },
  'cert-v28-batch': {
    dataTypeName: 'Batch Envelope Segments (FHS / BHS / BTS / FTS)',
    components: [
      { slot: 'FHS / FTS', label: 'File Wrapper', example: 'FTS-1 = # of batches' },
      { slot: 'BHS / BTS', label: 'Batch Wrapper', example: 'BTS-1 = # of MSH msgs' },
      { slot: 'Z*', label: 'Custom Z-Segment', example: 'Belongs to preceding MSH' },
    ],
    tableRef: 'HL7 v2.8 Ch. 2 — Batch Protocol Rules',
    tableCodes: [
      { code: 'BTS-1', meaning: 'Exact count of MSH messages inside BHS…BTS' },
      { code: 'FTS-1', meaning: 'Exact count of BHS/BTS batches inside FHS…FTS' },
      { code: 'ZPD', meaning: 'Site-local custom extension (not a new message)' },
    ],
    engineRule: {
      layer: 'Mirth File Reader / Batch Processor',
      title: 'Verify trailer counts before committing batch rows',
      summary:
        'Enable strict batch splitting in Mirth/Rhapsody and reconcile incoming MSH counts against BTS-1 so truncated SFTP transfers alert automatically.',
      snippet: `if (mshCount !== Number(bts1)) {\n  throw 'Truncated batch file: expected ' + bts1 + ' got ' + mshCount;\n}`,
    },
    interviewQa: {
      question:
        'A nightly billing batch contains 250 MSH messages and 250 custom ZPD segments. What should BTS-1 and FTS-1 equal?',
      strongAnswer:
        'BTS-1 counts logical messages (MSH headers), so it must equal 250—not 500. ZPD is just a custom extension segment attached inside each message. FTS-1 counts batches inside the file, so it equals 1.',
    },
  },
  'cert-fhir-cardinality': {
    dataTypeName: 'FHIR R4 StructureDefinition — Cardinality & Flags',
    components: [
      { slot: '1..1', label: 'Required Single', example: 'Observation.status = "final"' },
      { slot: '0..*', label: 'Optional Array', example: 'Observation.note = [{...}]' },
      { slot: '?!', label: 'Modifier Element', example: 'Changes resource meaning!' },
      { slot: 'Σ', label: 'Summary Element', example: 'Returned with _summary=true' },
    ],
    tableRef: 'FHIR R4 ObservationStatus ValueSet (required)',
    tableCodes: [
      { code: 'final', meaning: 'Complete & verified (OBX-11=F)' },
      { code: 'preliminary', meaning: 'Initial unverified result (OBX-11=P)' },
      { code: 'amended', meaning: 'Modified after final (OBX-11=C)' },
      { code: 'entered-in-error', meaning: 'Modifier — invalidates the observation!' },
    ],
    engineRule: {
      layer: 'CI/CD Pipeline + HAPI FHIR Validation',
      title: 'Validate every generated JSON against R4 StructureDefinitions',
      summary:
        'Run the HL7 FHIR Validator CLI in automated tests before promoting transform scripts so missing 1..1 fields or wrong array shapes are caught early.',
      snippet: `java -jar validator_cli.jar obs.json -version 4.0.1`,
    },
    interviewQa: {
      question:
        'What does the ?! (isModifier) symbol mean next to an element like Observation.status in the FHIR spec?',
      strongAnswer:
        'It warns implementers that the element can fundamentally invert or negate the meaning of the resource—for example, status="entered-in-error" means the Potassium value must NOT be treated as a real clinical result. Systems cannot safely ignore modifier elements.',
    },
  },
  'cert-fhir-rest': {
    dataTypeName: 'FHIR R4 REST Search — Token, Reference & _include',
    components: [
      { slot: 'system|code', label: 'Token Search', example: 'http://loinc.org|2823-3' },
      { slot: 'subject=', label: 'Reference Search', example: 'Patient/pat-904821' },
      { slot: '_include', label: 'Forward Join', example: 'Observation:subject' },
    ],
    tableRef: 'FHIR R4 Search Modifiers & Bundle Types',
    tableCodes: [
      { code: '_include', meaning: 'Include resources referenced BY results' },
      { code: '_revinclude', meaning: 'Include resources referencing AT results' },
      { code: 'searchset', meaning: 'Bundle.type returned for GET search queries' },
      { code: 'If-None-Exist', meaning: 'Header for conditional POST create (no dupes)' },
    ],
    engineRule: {
      layer: 'API Gateway / FHIR Client Integration',
      title: 'Use _include bundles to eliminate N+1 REST round-trips',
      summary:
        'Fetching Observations plus their referenced Patient in one searchset Bundle lowers latency and reduces rate-limit pressure on hospital FHIR APIs.',
      snippet: `GET /Observation?subject=Patient/pat-904821&code=http://loinc.org|2823-3&_include=Observation:subject`,
    },
    interviewQa: {
      question:
        'Explain the difference between _include and _revinclude in a FHIR R4 search query.',
      strongAnswer:
        '_include pulls related resources that your matched resource points TO (forward reference, e.g., Observation → subject Patient). _revinclude pulls resources that point AT your matched resource (reverse reference, e.g., searching Patient and pulling Observations referencing it).',
    },
  },
  'cert-fhir-terminology': {
    dataTypeName: 'FHIR R4 Coding — Canonical CodeSystem URIs',
    components: [
      { slot: 'Coding.system', label: 'Canonical URI (exact!)', example: 'http://loinc.org' },
      { slot: 'Coding.code', label: 'Standard Code', example: '2823-3' },
      { slot: 'Coding.display', label: 'Human Label', example: 'Potassium' },
    ],
    tableRef: 'Official HL7 Canonical Terminology URIs',
    tableCodes: [
      { code: 'http://loinc.org', meaning: 'LOINC (labs, vitals, documents)' },
      { code: 'http://snomed.info/sct', meaning: 'SNOMED CT (problems, procedures)' },
      { code: 'http://unitsofmeasure.org', meaning: 'UCUM (standardized measurement units)' },
      { code: 'http://www.ama-assn.org/go/cpt', meaning: 'CPT procedure codes' },
    ],
    engineRule: {
      layer: 'FHIR Terminology Mapping Table',
      title: 'Centralize canonical URIs as immutable constants',
      summary:
        'Never concatenate "https://" or shorthand strings like "LOINC" into Coding.system—load exact URIs from shared constants in your transform library.',
      snippet: `const SYSTEMS = { LOINC: 'http://loinc.org', UCUM: 'http://unitsofmeasure.org' };`,
    },
    interviewQa: {
      question:
        'Why does "https://loinc.org" fail FHIR validation even though it opens in a browser?',
      strongAnswer:
        'In FHIR, CodeSystem.system is an exact case- and scheme-sensitive namespace identifier, not a web URL to fetch. Validators and terminology servers perform literal string matching, so https://loinc.org will not match http://loinc.org.',
    },
  },
  'cert-fhir-operation': {
    dataTypeName: 'FHIR R4 OperationOutcome — Issue Diagnostics',
    components: [
      { slot: 'severity', label: 'Impact Level', example: 'error | fatal | warning | info' },
      { slot: 'code', label: 'IssueType (required)', example: 'value | required | invalid' },
      { slot: 'expression', label: 'FHIRPath Pointer', example: 'Patient.birthDate' },
    ],
    tableRef: 'FHIR REST HTTP Status Codes',
    tableCodes: [
      { code: '400', meaning: 'Bad Request — malformed JSON syntax or bad query' },
      { code: '401', meaning: 'Unauthorized — missing/expired OAuth2 token' },
      { code: '409', meaning: 'Conflict — ETag/version concurrency mismatch' },
      { code: '422', meaning: 'Unprocessable Entity — fails FHIR rule/cardinality' },
    ],
    engineRule: {
      layer: 'FHIR Ingestion & Error Queue Monitoring',
      title: 'Log OperationOutcome.issue[].expression to speed triage',
      summary:
        'Treat HTTP 422 as a data-fix error (do not auto-retry unchanged payloads), and parse expression[] directly into your alert ticket.',
      snippet: `if (status === 422) {\n  alertOps(outcome.issue[0].expression[0] + ': ' + outcome.issue[0].diagnostics);\n}`,
    },
    interviewQa: {
      question:
        'What is the difference between HTTP 400 and HTTP 422 when posting a Patient resource to a FHIR server?',
      strongAnswer:
        '400 Bad Request means the server couldn’t parse the request syntax (e.g., broken JSON or invalid URL parameter). 422 Unprocessable Entity means the JSON parsed fine, but the resource violated a FHIR semantic/profile rule—like a bad date regex or missing required element—detailed in OperationOutcome.',
    },
  },
  'job-mirth-js': {
    dataTypeName: 'Mirth E4X XML Access & String Normalization',
    components: [
      { slot: 'msg["PID"]', label: 'Segment Node', example: 'E4X XMLList' },
      { slot: '.toString()', label: 'JS Primitive Cast', example: 'Required before regex!' },
      { slot: '/\\D/g', label: 'Global Non-Digit Regex', example: 'Strips ( ) - and spaces' },
    ],
    tableRef: 'XTN — Extended Telecommunication Number (PID-13)',
    tableCodes: [
      { code: 'XTN.1', meaning: 'Telephone Number (legacy string, e.g. (206) 555-0194)' },
      { code: 'PRN', meaning: 'HL70201: Primary Residence Number' },
      { code: 'WPN', meaning: 'HL70201: Work Number' },
      { code: 'CP', meaning: 'HL70202: Cellular Phone' },
    ],
    engineRule: {
      layer: 'Mirth Source Transformer (JavaScript)',
      title: 'Always cast E4X XML to string and sanitize defensively',
      summary:
        'Calling .replace() directly on a Mirth E4X node can behave unexpectedly. Cast with .toString(), trim whitespace, and validate digit length before SQL inserts.',
      snippet: `var digits = msg['PID']['PID.13']['PID.13.1'].toString().replace(/\\D/g, '');\nif (digits.length === 10) channelMap.put('phone', digits);`,
    },
    interviewQa: {
      question:
        'Why do Mirth Connect developers always chain .toString() when reading HL7 fields in a JavaScript transformer?',
      strongAnswer:
        'Mirth exposes parsed HL7 messages as E4X XML objects (XMLList), not plain JavaScript strings. Calling string methods like .trim(), .split(), or strict === comparisons without .toString() causes subtle bugs and silent truthiness failures.',
    },
  },
  'job-mirth-reprocess': {
    dataTypeName: 'Mirth Connect Message Lifecycle & Queue States',
    components: [
      { slot: 'RECEIVED', label: 'Inbound Accepted', example: 'Source connector saved' },
      { slot: 'ERROR', label: 'Processing Halted', example: 'Fix rule before reprocess' },
      { slot: 'QUEUED', label: 'FIFO Waiting', example: 'Held behind ERROR item' },
      { slot: 'SENT', label: 'ACK Confirmed', example: 'Destination received OK' },
    ],
    tableRef: 'Interface Operations Escalation SOP',
    tableCodes: [
      { code: '1. Diagnose', meaning: 'Read ERROR response & identify missing xref/field' },
      { code: '2. Fix & Deploy', meaning: 'Update lookup table / transformer & redeploy' },
      { code: '3. Reprocess', meaning: 'Replay original errored message (never delete!)' },
      { code: '4. Verify', meaning: 'Confirm ERROR=0 and QUEUED=0 drained cleanly' },
    ],
    engineRule: {
      layer: 'Mirth Connect Channel Configuration',
      title: 'Enable Destination Queue + Alert on Queue Depth Threshold',
      summary:
        'Queueing prevents dropped admits during vendor downtime, and setting an automated alert on ERROR >= 1 catches stuck FIFO feeds before clerks notice.',
      snippet: `// Alert rule: Channel ADT_IN_EPIC\nif (errorCount > 0 || queuedCount > 10) notify('#ops-interfaces');`,
    },
    interviewQa: {
      question:
        'An ADT channel has 1 errored message and 14 queued behind it. Why shouldn’t you delete the errored message to unblock the queue?',
      strongAnswer:
        'Deleting an errored admit silently drops a real patient event—causing missing charts, billing failures, and potential patient safety gaps. You must fix the root cause (e.g., missing lookup key), deploy, and reprocess so all 15 messages arrive in original chronological order.',
    },
  },
  'job-sql-audit': {
    dataTypeName: 'SQL Aggregation & Reconciliation Patterns',
    components: [
      { slot: 'GROUP BY', label: 'Collapse Rows', example: 'One bucket per MRN' },
      { slot: 'HAVING', label: 'Post-Aggregate Filter', example: 'COUNT(*) > 1' },
      { slot: 'LEFT JOIN', label: 'Gap Check', example: 'Find missing target rows' },
    ],
    tableRef: 'Essential Interface Analyst SQL Toolkit',
    tableCodes: [
      { code: 'WHERE', meaning: 'Filters individual rows BEFORE grouping' },
      { code: 'HAVING', meaning: 'Filters grouped aggregates (COUNT, SUM, MAX)' },
      { code: 'UNIQUE', meaning: 'DB constraint blocking duplicate MRN inserts' },
      { code: 'UPSERT', meaning: 'INSERT ... ON CONFLICT DO UPDATE (idempotent)' },
    ],
    engineRule: {
      layer: 'Database Schema + Post-Go-Live Audit',
      title: 'Pair idempotent SQL upserts with automated duplicate checks',
      summary:
        'Adding a UNIQUE constraint on (assigning_authority, mrn) plus ON CONFLICT UPDATE prevents retries or reprocessed messages from duplicating rows.',
      snippet: `INSERT INTO staging_patients (mrn, last_name, first_name)\nVALUES (:mrn, :last, :first)\nON CONFLICT (mrn) DO UPDATE SET last_name = EXCLUDED.last_name;`,
    },
    interviewQa: {
      question:
        'What is the difference between WHERE and HAVING when auditing HL7 records in SQL?',
      strongAnswer:
        'WHERE filters raw rows before aggregation (e.g., WHERE admit_ts >= CURRENT_DATE), while HAVING filters grouped results after GROUP BY (e.g., HAVING COUNT(*) > 1 to spot duplicate MRNs).',
    },
  },
  'job-mllp-socket': {
    dataTypeName: 'MLLP — Minimal Lower Layer Protocol Wire Framing',
    components: [
      { slot: '0x0B', label: 'Start Block <VT>', example: 'Decimal 11 (Vertical Tab)' },
      { slot: '0x0D', label: 'Segment Term <CR>', example: 'Decimal 13 (Carriage Return)' },
      { slot: '0x1C 0x0D', label: 'End Block <FS><CR>', example: 'Decimal 28 + 13' },
    ],
    tableRef: 'HL7 v2 TCP/IP Transport Layer Checklist',
    tableCodes: [
      { code: '0x0B', meaning: 'Start of every MLLP message (<VT>)' },
      { code: '0x1C 0x0D', meaning: 'End of every MLLP message (<FS><CR>)' },
      { code: '\\r (0x0D)', meaning: 'Segment delimiter between MSH/EVN/PID (never \\n alone!)' },
      { code: 'TCP :6661', meaning: 'Typical hospital MLLP listener port' },
    ],
    engineRule: {
      layer: 'Mirth TCP/MLLP Listener Settings',
      title: 'Verify transmission mode = MLLP & segment ending = 0x0D',
      summary:
        'When a vendor says "we sent the message" but received count stays 0, verify firewall port reachability, TCP mode = MLLP, and packet framing bytes (0x0B / 0x1C 0x0D).',
      snippet: `Start of Message: 0x0B (<VT>)\nSegment Separator: 0x0D (<CR>)\nEnd of Message:   0x1C 0x0D (<FS><CR>)`,
    },
    interviewQa: {
      question:
        'A vendor confirms TCP port 6661 is open and they are writing HL7 strings, yet Mirth shows 0 messages received. What do you check first?',
      strongAnswer:
        'I check MLLP framing bytes first—confirming the vendor wraps every payload with start byte 0x0B (<VT>), terminates segments with 0x0D (<CR>), and closes messages with 0x1C 0x0D (<FS><CR>). Missing the end block causes the listener to wait indefinitely until timeout.',
    },
  },
  'job-change-mgmt': {
    dataTypeName: 'MSH-11 — Processing ID & Cutover Spec Governance',
    components: [
      { slot: 'MSH-11', label: 'Processing ID (PT)', example: 'P / T / D' },
      { slot: 'MSH-12', label: 'Version ID (VID)', example: '2.5.1' },
      { slot: 'Host/Port', label: 'Network Endpoint', example: 'prod host + prod port' },
    ],
    tableRef: 'HL70103 — Processing ID',
    tableCodes: [
      { code: 'P', meaning: 'Production — live patient care data' },
      { code: 'T', meaning: 'Training / Testing — non-production environment' },
      { code: 'D', meaning: 'Debugging — diagnostic/sandbox trace' },
    ],
    engineRule: {
      layer: 'Environment Config & CAB Go-Live Gate',
      title: 'Externalize ports, hosts, and MSH-11 into environment maps',
      summary:
        'Never hardcode UAT hosts or MSH-11="T" inside channel transformers. Read them from per-environment configuration maps checked during CAB review.',
      snippet: `msg['MSH']['MSH.11']['MSH.11.1'] = $cfg('HL7_PROCESSING_ID'); // "P" in Prod`,
    },
    interviewQa: {
      question:
        'What are the top five items on your pre-cutover checklist before promoting a Mirth channel from Test to Production?',
      strongAnswer:
        'Verify MSH-11 is flipped to P, confirm Prod endpoints/ports and firewall rules (zero PHI going to UAT), validate lookup tables & credentials, confirm monitoring/alerts and queue depth thresholds are active, and document a tested rollback plan.',
    },
  },
  'senior-adt-a40-merge': {
    dataTypeName: 'ADT^A40 — Patient Merge (PID-3 Surviving vs. MRG-1 Prior)',
    components: [
      { slot: 'PID-3', label: 'Surviving MRN (KEEP)', example: '904821^^^MERCY^MR' },
      { slot: 'MRG-1', label: 'Prior MRN (RETIRE)', example: '882014^^^MERCY^MR' },
      { slot: 'MRG-7', label: 'Prior Name (Audit)', example: 'RIVERA^ELLEN' },
    ],
    tableRef: 'HL7 v2.5+ Merge Event Reference',
    tableCodes: [
      { code: 'A40', meaning: 'Merge Patient — Patient Identifier List (preferred)' },
      { code: 'A34', meaning: 'Merge Patient Info — Patient ID only (legacy)' },
      { code: 'PID-3', meaning: 'TARGET / Surviving chart that keeps all history' },
      { code: 'MRG-1', meaning: 'SOURCE / Duplicate chart retired after reparenting' },
    ],
    engineRule: {
      layer: 'Mirth Merge Handler + Transaction Integrity',
      title: 'Always wrap merge reparenting inside an atomic DB transaction',
      summary:
        'Verify both MRNs exist (or handle un-received prior MRN gracefully), reparent labs/orders/visits from MRG-1 to PID-3, mark MRG-1 merged, and write an immutable HIM audit log.',
      snippet: `var keepMrn = msg['PID']['PID.3']['PID.3.1'].toString();\nvar retireMrn = msg['MRG']['MRG.1']['MRG.1.1'].toString();\nif (keepMrn === retireMrn) throw 'Self-merge blocked: PID-3 equals MRG-1';`,
    },
    interviewQa: {
      question:
        'In an ADT^A40 patient merge message, which MRN survives and which MRN is retired—and what happens if you swap them?',
      strongAnswer:
        'PID-3 holds the surviving MRN you keep, and MRG-1 holds the prior duplicate MRN being retired into it. Swapping them merges the active longitudinal chart into the retired stub—orphaning active orders, hiding allergies, and requiring an emergency HIM unmerge.',
    },
  },
  'senior-fanout-filter': {
    dataTypeName: 'Multi-Destination Routing & Event/Class Filters',
    components: [
      { slot: 'MSH-9.2', label: 'Trigger Event', example: 'A01 vs A04' },
      { slot: 'PV1-2', label: 'Patient Class', example: 'I (Inpatient) vs O (Outpatient)' },
      { slot: 'return false', label: 'Mirth Filter', example: 'Skips destination (FILTERED)' },
    ],
    tableRef: 'HL70004 (Patient Class) & Mirth Filter Outcomes',
    tableCodes: [
      { code: 'return true', meaning: 'Route message to this destination (SENT)' },
      { code: 'return false', meaning: 'Cleanly skip this destination (FILTERED, no error!)' },
      { code: 'I', meaning: 'Inpatient — route to Lab + Inpatient Pharmacy' },
      { code: 'O', meaning: 'Outpatient — route to Lab, skip Inpatient Pharmacy' },
    ],
    engineRule: {
      layer: 'Mirth Destination Filter (JavaScript)',
      title: 'Filter per-destination—never at the Source—for fan-out channels',
      summary:
        'Putting an inpatient-only filter on the Source connector blocks Lab from receiving A04 outpatients too. Place restrictive rules strictly on the Pharmacy destination filter.',
      snippet: `// Pharmacy Destination Filter (Inpatient ADT^A01 only)\nvar evt = msg['MSH']['MSH.9']['MSH.9.2'].toString();\nvar cls = msg['PV1']['PV1.2'].toString();\nreturn (evt === 'A01' && cls === 'I');`,
    },
    interviewQa: {
      question:
        'You have one ADT source feeding both Lab and Inpatient Pharmacy. How do you stop outpatient ADT^A04 messages from hitting Pharmacy without affecting Lab?',
      strongAnswer:
        'Use a destination-level filter on the Pharmacy connector rather than a source filter. Return false when MSH-9.2 is A04 or PV1-2 is not I, so Mirth marks Pharmacy as FILTERED while Lab still receives every ADT message cleanly.',
    },
  },
  'senior-fifo-ordering': {
    dataTypeName: 'FIFO Queue Concurrency & Chronological Integrity',
    components: [
      { slot: 'Threads = 1', label: 'Strict FIFO Order', example: 'Single worker preserves sequence' },
      { slot: 'Threads > 1', label: 'Out-of-Order Hazard', example: 'A08 overtakes A01!' },
      { slot: 'MSH-7 / EVN-2', label: 'Event Timestamp', example: 'Audit chronological sequence' },
    ],
    tableRef: 'Mirth Connect Destination Queue Modes',
    tableCodes: [
      { code: 'Queue: Enabled', meaning: 'Buffers messages for ordered, durable delivery' },
      { code: 'Threads: 1', meaning: 'Strict FIFO — message N waits for ACK of N-1' },
      { code: 'Rotate: Off', meaning: 'Prevents skipping ahead past an errored A01' },
      { code: 'Threads: 4', meaning: 'Parallel — safe ONLY for stateless/independent feeds' },
    ],
    engineRule: {
      layer: 'Mirth Destination Connector Settings',
      title: 'Always lock stateful ADT queues to 1 thread (strict FIFO)',
      summary:
        'Stateful events (A01 → A08 → A02 → A03 → A40) depend strictly on arrival order. Multi-threading lets a fast A08 overtake a slower A01 and fail with "Patient not found".',
      snippet: `Destination Queue: ON (Attempt first)\nQueue Threads:     1 (Strict FIFO)\nRetry Interval:    30s (preserve head-of-line order)`,
    },
    interviewQa: {
      question:
        'An ADT^A08 demographic update occasionally fails with "Patient not found" even though the ADT^A01 arrived milliseconds earlier. How do you diagnose and fix it?',
      strongAnswer:
        'That is a classic race condition caused by parallel queue threads processing A08 faster than A01. I verify timestamps in the message browser, then switch the destination queue to strictly single-threaded FIFO (Queue Threads = 1) with head-of-line blocking enabled so A01 completes and returns AA before A08 dispatches.',
    },
  },
};

export function getMissionDeepDive(mission: Mission): DeepDiveData {
  return (
    DEEP_DIVE_BY_MISSION[mission.id] ?? {
      dataTypeName: `${mission.code} — HL7 Segment Structure`,
      components: [
        { slot: 'MSH-9', label: 'Message Type', example: mission.code },
        { slot: 'MSH-10', label: 'Control ID', example: 'MSG90001' },
      ],
      tableRef: 'HL7 Standard Table Reference',
      tableCodes: [
        { code: 'AA', meaning: 'Application Accept' },
        { code: 'AE', meaning: 'Application Error (fix field)' },
        { code: 'AR', meaning: 'Application Reject (structural)' },
      ],
      engineRule: {
        layer: 'Interface Engine Rule',
        title: 'Validate required fields before downstream routing',
        summary: mission.xrayDebrief.whyItMatters,
        snippet: mission.xrayDebrief.specRule,
      },
      interviewQa: {
        question: `How would you diagnose and prevent the "${mission.title}" failure in production?`,
        strongAnswer: `${mission.xrayDebrief.whyItMatters} ${mission.xrayDebrief.himBridge}`,
      },
    }
  );
}
