---
name: Propose a New HL7 / FHIR Scenario
about: Share an anonymized, synthetic interface issue to turn into an interactive mission
title: "[Scenario] <Message Type> — <Short Incident Title>"
labels: enhancement, scenario-idea
assignees: ''
---

## Safety Check
- [ ] I confirm this scenario uses **100% synthetic / fictional data** and contains **zero PHI**.

## Scenario Summary
- **Message / Standard:** (e.g. `ADT^A08`, `ORM^O01`, `ORU^R01`, `ADT^A40`, `FHIR R4 Observation`)
- **Difficulty:** `Starter` / `Analyst` / `Critical` / `Senior`
- **Track:** `Live Triage` / `Builder` / `V2-to-FHIR` / `Cert Prep` / `Job-Ready Analyst`

## What Breaks in Production?
Briefly describe the broken field (e.g. `PID-3`, `OBX-8`, `MRG-1`), the downstream symptom (e.g. rejected ACK `AE`/`AR`, stalled queue, wrong FHIR path), and why it matters clinically.

## Synthetic Sample Payload (Optional)
```hl7
MSH|^~\&|EPIC_ADT|MERCY_MAIN|SUNQUEST_LIS|MERCY_MAIN|20260101120000||ADT^A01|MSG0001|P|2.5.1
```

## Interview Question / Takeaway (Optional)
Share 1 question hiring managers ask about this pattern and what a strong analyst answer includes.
