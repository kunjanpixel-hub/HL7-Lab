export interface RoadmapItem {
  id: string;
  label: string;
  meta: string;
}

export interface RoadmapSprint {
  number: 1 | 2 | 3 | 4;
  title: string;
  weeks: string;
  focus: string;
  items: RoadmapItem[];
}

export const ROADMAP_SPRINTS: RoadmapSprint[] = [
  {
    number: 1,
    title: 'Sprint 1 · Foundations & Lab 1',
    weeks: 'Weeks 1–4',
    focus: 'HL7 v2 Syntax, SQL Essentials & Mirth Connect 4.5.2',
    items: [
      {
        id: 's1-syntax',
        label: 'Master HL7 v2 delimiters (|^~\\&) and core ADT/ORM/ORU segments',
        meta: 'Live Triage + Builder tracks',
      },
      {
        id: 's1-sql',
        label: 'Practice SQL Essentials (SELECT, LEFT JOIN, WHERE, GROUP BY)',
        meta: 'Audit duplicate MRNs',
      },
      {
        id: 's1-mirth-lab1',
        label: 'Build Mirth Connect 4.5.2 Lab 1: ADT^A01 feed into SQL staging table',
        meta: 'Portfolio Lab #1',
      },
      {
        id: 's1-accelero',
        label: 'Activate Canada Health Infoway Accelero access & sandbox docs',
        meta: 'Free resource access',
      },
    ],
  },
  {
    number: 2,
    title: 'Sprint 2 · v2.8 Control Deep Dive',
    weeks: 'Weeks 5–8',
    focus: 'JavaScript Transformers & Official v2.8 Spec Mastery',
    items: [
      {
        id: 's2-js',
        label: 'Write JavaScript transformers for phone cleanup, PID-5 parsing & filters',
        meta: 'Mirth Transformer skills',
      },
      {
        id: 's2-escapes',
        label: 'Drill escape sequences (\\F\\, \\S\\, \\T\\, \\R\\, \\E\\) and |""| null semantics',
        meta: 'Cert Prep · v2.8 Pack',
      },
      {
        id: 's2-acks',
        label: 'Compare Enhanced ACK (CA/CE/CR) vs. Application ACK (AA/AE/AR)',
        meta: 'MSA & ERR diagnostics',
      },
      {
        id: 's2-types',
        label: 'Review composite data types (CWE, XPN, XAD, DTM, EI, HD) & batch framing',
        meta: 'FHS/BHS/BTS/FTS',
      },
    ],
  },
  {
    number: 3,
    title: 'Sprint 3 · Exam 1 & FHIR R4 Lab 2',
    weeks: 'Weeks 9–12',
    focus: 'Milestone Exam 1 + FHIR R4 REST APIs & Postman',
    items: [
      {
        id: 's3-exam1',
        label: 'Milestone Exam 1 (Week 10): Pass HL7 v2.8 Control Specialist',
        meta: 'Official Certification #1',
      },
      {
        id: 's3-fhir-rest',
        label: 'Run FHIR R4 REST calls in Postman (GET, POST, PUT, _include, _has)',
        meta: 'HAPI FHIR sandbox',
      },
      {
        id: 's3-lab2',
        label: 'Build Lab 2: Transform ORU^R01 Potassium into FHIR R4 Observation JSON',
        meta: 'Portfolio Lab #2',
      },
      {
        id: 's3-bindings',
        label: 'Study terminology bindings (required vs. extensible) & LOINC systems',
        meta: 'Cert Prep · FHIR Pack',
      },
    ],
  },
  {
    number: 4,
    title: 'Sprint 4 · Exam 2 & Portfolio Launch',
    weeks: 'Weeks 13–16',
    focus: 'Validator CLI, Milestone Exam 2 & Career Launch',
    items: [
      {
        id: 's4-validator',
        label: 'Run HL7 FHIR Validator CLI and debug OperationOutcome payloads',
        meta: '400 / 409 / 422 triage',
      },
      {
        id: 's4-exam2',
        label: 'Milestone Exam 2 (Week 15): Pass HL7 FHIR Foundational Implementer',
        meta: 'Official Certification #2',
      },
      {
        id: 's4-job-ready',
        label: 'Complete all 5 Job-Ready Analyst missions (JS, Queue, SQL, MLLP, Cutover)',
        meta: 'Interview readiness',
      },
      {
        id: 's4-launch',
        label: 'Week 16 Launch: Publish GitHub labs + share Rank Card on LinkedIn',
        meta: 'Portfolio & hiring',
      },
    ],
  },
];
