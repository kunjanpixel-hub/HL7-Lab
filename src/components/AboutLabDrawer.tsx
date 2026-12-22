import {
  Activity,
  Briefcase,
  Cpu,
  Lock,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import { MISSIONS } from '../data/missions';

interface AboutLabDrawerProps {
  open: boolean;
  onClose: () => void;
}

const CAPABILITY_PILLARS = [
  {
    icon: Terminal,
    title: 'HL7 v2.x & v2.8 Control',
    detail: 'Delimiters, escape sequences, null vs. empty semantics, batch framing, Z-segments, and two-stage Enhanced ACKs.',
  },
  {
    icon: Cpu,
    title: 'Interface Engine Operations',
    detail: 'Mirth Connect / Rhapsody-style queue triage, MLLP framing, multi-destination fan-out filters, FIFO ordering, and JS transformers.',
  },
  {
    icon: Activity,
    title: 'FHIR R4 & Terminology',
    detail: 'Live side-by-side v2-to-FHIR JSON highlighting, cardinality checks, LOINC/UCUM URIs, REST search chaining, and OperationOutcome debugging.',
  },
  {
    icon: Briefcase,
    title: 'HIM → Analyst Readiness',
    detail: 'ADT^A40 patient merges, SQL duplicate-MRN audits, test-to-prod change management, and 27 built-in interview Q&As.',
  },
];

const STACK_TAGS = [
  'React 19',
  'TypeScript',
  'Tailwind CSS v4',
  'Web Audio API',
  'Canvas PNG Export',
  'localStorage Only',
];

export function AboutLabDrawer({ open, onClose }: AboutLabDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="About HL7 LiveLab"
    >
      <div
        className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="animate-fade-lift relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-800 bg-[#0D131F] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-100">About HL7 LiveLab</h2>
            <p className="text-xs text-slate-400">
              Built for the HIM → Clinical Interface Analyst transition
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close about panel"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 transition-colors hover:border-slate-500 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {/* Why It Exists */}
          <section className="space-y-2">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
              Why This Exists
            </p>
            <p className="text-sm leading-relaxed text-slate-300">
              Most HL7 resources start with dense specification PDFs. HL7 LiveLab flips that
              around with <strong className="font-semibold text-slate-100">{MISSIONS.length} hands-on incident labs</strong>:
              you diagnose real-style NAK rejections, inspect pipe-and-caret syntax live, map
              legacy fields to FHIR R4 JSON, and rehearse production interview questions right
              after each fix.
            </p>
          </section>

          {/* Zero-PHI Trust Card */}
          <section className="rounded-xl border border-emerald-500/35 bg-emerald-500/[0.07] p-4">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-300">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-emerald-200">
                  100% Synthetic Data · Zero PHI
                </h3>
                <p className="text-xs leading-relaxed text-slate-300">
                  Every patient name, MRN, order ID, lab value, and message payload in this lab is
                  fictional and de-identified. No patient data is ever accepted, transmitted, or
                  stored on a server.
                </p>
                <p className="flex items-center gap-1.5 pt-1 font-mono text-[11px] text-emerald-300/90">
                  <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                  Client-side only · Progress saved in browser localStorage
                </p>
              </div>
            </div>
          </section>

          {/* Core Competencies */}
          <section className="space-y-2.5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Standards &amp; Skills Covered
            </p>
            <div className="space-y-2">
              {CAPABILITY_PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-xl border border-slate-800/90 bg-[#0F1623] p-3.5"
                  >
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
                      <h3 className="text-xs font-semibold text-slate-100">{item.title}</h3>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                      {item.detail}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Stack */}
          <section className="space-y-2.5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Technical Stack
            </p>
            <div className="flex flex-wrap gap-1.5">
              {STACK_TAGS.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md border border-slate-800 bg-slate-900/90 px-2.5 py-1 font-mono text-[11px] text-slate-300"
                >
                  {tag}
                </span>
              ))}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-800 px-5 py-3.5 text-xs text-slate-400">
          Built as a practical learning &amp; portfolio lab for health IT and interoperability professionals.
        </div>
      </aside>
    </div>
  );
}
