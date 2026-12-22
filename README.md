# HL7 LiveLab

![HL7 LiveLab — Interactive HL7 v2.x and FHIR R4 Training Lab](public/og-image.png)

**Debug live HL7 feeds before you read a spec.**

HL7 LiveLab is an interactive, hands-on training lab built for healthcare professionals transitioning from **Health Information Management (HIM)** into **Clinical Interface Analyst** roles. Instead of dense PDF walls, learners troubleshoot realistic **ACK/NAK rejections**, inspect **Mirth Connect / Rhapsody-style engine logs**, map legacy **HL7 v2** segments directly to **FHIR R4 JSON**, and practice **Interface Analyst interview Q&As**.

> **Privacy & Compliance:** 100% synthetic, de-identified data. Zero PHI is accepted, transmitted, or stored. All progress runs locally in the browser (`localStorage`).

---

## Key Features

- **27 Hands-On Scenarios Across 5 Tracks**
  - **Live Triage (6):** Fix broken `ADT`, `ORM`, `ORU`, and `ACK` messages halting hospital workflows.
  - **Pipe & Caret Builder (3):** Assemble valid `MSH`, `PID`, `PV1`, `ORC`, `OBR`, and `OBX` segments from chart facts.
  - **V2-to-FHIR Translator (2):** Live side-by-side split view highlighting matching multi-line FHIR R4 JSON blocks with cardinality and terminology system URIs (`http://loinc.org`, `http://unitsofmeasure.org`).
  - **Cert Prep (8):** Targeted drills aligned to **HL7 v2.8 Control** (escapes, null vs. empty, Enhanced ACKs, batch framing) and **FHIR R4** (cardinality, REST search chaining, terminology binding, `OperationOutcome`).
  - **Job-Ready Analyst (8):** Mirth JS transformers, queue reprocessing, SQL duplicate-MRN audits, MLLP framing, test-vs-prod cutover checks, plus **3 Senior Interface bonus labs** (`ADT^A40` patient merge, multi-destination fan-out filtering, FIFO queue ordering hazards).
- **Real-World Engine Log View:** Toggle any mission between **LiveLab X-Ray** and a Mirth-style **Engine Queue Row + raw MLLP ACK/NAK (`MSA|AR` / `MSA|AA`, `ERR`) + ServiceNow-style alert ticket**.
- **Analyst Deep Dive Panel:** Every solved mission unlocks an expandable breakdown with composite data types & HL7 table codes, permanent interface engine prevention rules, and realistic interview prep Q&As with collapsible model answers.
- **Personalized Share Rank Card:** Track XP levels (L1–L5), streak, accuracy, exam readiness badges, and export a **1200×880 PNG badge** with an optional custom learner name and auto-detected live URL.
- **16-Week Cert Track Roadmap & Cheat Sheet:** Persistent 4-sprint checklist and quick-reference drawer for delimiters, segment anatomy, v2.8 Control rules, and FHIR R4 exam patterns.
- **Daily On-Call Pager (60s):** Randomized timed triage drill to keep troubleshooting instincts sharp.

---

## Architecture & Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Audio & Media:** Synthesized Web Audio API cues (zero external audio files) and pure-Canvas PNG credential export
- **Persistence:** Client-side `localStorage` only (zero backend database or PHI exposure)
- **Automated Tests:** Built-in `node:test` suite verifying HL7 pipe alignment, parser integrity, engine log transitions, FHIR block highlighting, roadmap state, and share URL logic (**25/25 passing**)

```text
src/
├── components/   # Workbenches, pipeline visualizer, drawers, Share Rank Card
├── data/         # 27 synthetic missions, deep dive breakdowns, cheat sheet, roadmap
├── types/        # Strong TypeScript definitions for HL7, FHIR, and progress
└── utils/        # Pure parser, engine log builder, FHIR highlighter, audio, PNG export + tests
```

---

## Local Development

```bash
npm install
npm run dev       # Starts dev server on http://localhost:3000
npm run lint      # TypeScript check (tsc --noEmit)
npm run build     # Production build
npx tsx --test src/utils/*.test.ts   # Run all 25 automated unit tests
```

---

## Contributing New Scenarios (Health Tech Community)

Interface analysts, HIM specialists, and interoperability engineers are welcome to contribute **anonymized, synthetic** real-world debugging scenarios!

- See [CONTRIBUTING.md](CONTRIBUTING.md) for scenario guidelines and the Zero-PHI checklist.
- Submit a scenario idea using the [New Scenario Issue Template](.github/ISSUE_TEMPLATE/new-scenario.md).

---

## Built For the Interoperability Community

Built as an open, practical learning and portfolio project showcasing the bridge between **clinical HIM workflows** and **HL7 v2 / FHIR interface engineering**.

Connect on LinkedIn or open an issue to suggest your toughest on-call rejection!

*Suggested LinkedIn / GitHub profile setup:*
- Add this live app URL + repository link to your **LinkedIn Featured** section and **GitHub profile README**.
- Pin this repository on GitHub with topics: `hl7`, `fhir`, `healthcare-it`, `interoperability`, `mirth-connect`, `typescript`, `react`.
