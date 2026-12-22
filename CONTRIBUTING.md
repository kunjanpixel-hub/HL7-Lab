# Contributing to HL7 LiveLab

Thank you for helping grow a practical, open learning lab for HIM professionals and Clinical Interface Analysts!

## Golden Rule: Zero PHI Ever

Before opening an issue or pull request, confirm that **every** name, MRN, account number, order ID, provider ID, date of birth, phone number, facility code, and clinical result is **100% fictional and synthetic**. Never paste real or partially masked production HL7 logs.

## Ways to Contribute

1. **Suggest an anonymized incident** via the [New Scenario Issue Template](.github/ISSUE_TEMPLATE/new-scenario.md) (no code required!).
2. **Add a mission or Deep Dive improvement** in `src/data/` following existing TypeScript interfaces in `src/types/hl7.ts`.
3. **Improve HL7 / FHIR reference accuracy** in `src/components/CheatSheetDrawer.tsx` or `src/data/deepDiveData.ts`.
4. **Report bugs or accessibility improvements** with steps to reproduce.

## Pull Request Checklist

- [ ] Payloads contain **zero PHI** (100% synthetic data)
- [ ] Run automated tests: `npx tsx --test src/utils/*.test.ts` (all tests must pass, including exact HL7 pipe-index alignment checks!)
- [ ] Run type check: `npm run lint`
- [ ] Run production build: `npm run build`
- [ ] Briefly note the real-world workflow impact (why this bug matters on-call)
