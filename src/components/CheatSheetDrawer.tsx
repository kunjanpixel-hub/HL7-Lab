import { useState } from 'react';
import { X } from 'lucide-react';
import {
  FHIR_BINDING_STRENGTHS,
  FHIR_EXAM_WEIGHTS,
  FHIR_HTTP_STATUS_CODES,
  V28_BATCH_FRAMING,
  V28_COMPOSITE_TYPES,
  V28_ENHANCED_ACKS,
  V28_ESCAPE_SEQUENCES,
  V28_NULL_SEMANTICS,
} from '../data/certCheatSheet';
import {
  ACK_CODE_REFERENCE,
  DELIMITER_SPECS,
  SEGMENT_SPECS,
  V2_TO_FHIR_CHEATSHEET,
} from '../data/hl7Dictionary';
import type { DelimiterChar } from '../types/hl7';

type CheatTab = 'core' | 'v28' | 'fhir';

interface CheatSheetDrawerProps {
  open: boolean;
  onClose: () => void;
}

const DELIMITER_ORDER: DelimiterChar[] = ['|', '^', '~', '\\', '&'];

export function CheatSheetDrawer({ open, onClose }: CheatSheetDrawerProps) {
  const [tab, setTab] = useState<CheatTab>('core');

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="HL7 Quick Cheat Sheet"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-950/70 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <aside className="animate-slide-in-right relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-800 bg-[#0D131F] shadow-2xl">
        <div className="border-b border-slate-800 px-5 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-100">Quick Cheat Sheet</h2>
              <p className="text-xs text-slate-400">
                Core v2 syntax, v2.8 Control &amp; FHIR R4 Exam specs
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close cheat sheet drawer"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Segmented Reference Tabs */}
          <div
            role="tablist"
            aria-label="Cheat sheet sections"
            className="mt-3.5 grid grid-cols-3 gap-1 rounded-lg border border-slate-800 bg-[#0A0E16] p-1"
          >
            {(
              [
                { id: 'core', label: 'Core v2' },
                { id: 'v28', label: 'v2.8 Control' },
                { id: 'fhir', label: 'FHIR R4 Exam' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`whitespace-nowrap rounded-md px-2 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  tab === t.id
                    ? 'bg-cyan-500/15 text-cyan-200 ring-1 ring-cyan-500/35'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {tab === 'core' && (
            <>
          {/* Delimiters */}
          <section>
            <h3 className="mb-2.5 text-xs font-semibold text-cyan-400">
              Encoding Delimiters (|^~\&amp;)
            </h3>
            <div className="divide-y divide-slate-800/80 rounded-lg border border-slate-800 bg-[#0A0E16]">
              {DELIMITER_ORDER.map((ch) => {
                const d = DELIMITER_SPECS[ch];
                return (
                  <div key={ch} className="flex items-start gap-3 px-3.5 py-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-slate-800 font-mono text-sm font-bold text-amber-300">
                      {d.char}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-100">
                        {d.name}{' '}
                        <span className="font-mono font-normal text-slate-500">· {d.position}</span>
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">{d.role}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Core Segments */}
          <section>
            <h3 className="mb-2.5 text-xs font-semibold text-cyan-400">Core Segment Table</h3>
            <div className="overflow-hidden rounded-lg border border-slate-800 bg-[#0A0E16]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 bg-[#101827] text-[11px] text-slate-400">
                  <tr>
                    <th className="px-3 py-2 font-medium">Seg</th>
                    <th className="px-3 py-2 font-medium">Name &amp; Purpose</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {Object.values(SEGMENT_SPECS).map((seg) => (
                    <tr key={seg.id}>
                      <td className="px-3 py-2 align-top font-mono font-bold text-emerald-300">
                        {seg.id}
                      </td>
                      <td className="px-3 py-2">
                        <p className="font-medium text-slate-200">{seg.name}</p>
                        <p className="text-[11px] text-slate-400">{seg.summary}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Timestamp & ACK Codes */}
          <section>
            <h3 className="mb-2.5 text-xs font-semibold text-cyan-400">
              DTM Timestamp &amp; ACK Codes
            </h3>
            <div className="mb-3 rounded-lg border border-slate-800 bg-[#0A0E16] px-3.5 py-2.5">
              <p className="font-mono text-xs text-slate-200">
                <span className="text-cyan-400">YYYYMMDDHHMMSS</span>
                <span className="mx-2 text-slate-600">→</span>
                <span className="text-emerald-300">20261219174500</span>
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                No dashes, slashes, spaces, or colons in HL7 v2 DTM fields.
              </p>
            </div>
            <div className="space-y-2">
              {ACK_CODE_REFERENCE.map((ack) => (
                <div
                  key={ack.code}
                  className="rounded-lg border border-slate-800 bg-[#0A0E16] px-3.5 py-2.5"
                >
                  <p className="text-xs font-semibold text-slate-100">
                    <span
                      className={`mr-2 font-mono font-bold ${
                        ack.tone === 'emerald'
                          ? 'text-emerald-400'
                          : ack.tone === 'amber'
                            ? 'text-amber-400'
                            : 'text-rose-400'
                      }`}
                    >
                      {ack.code}
                    </span>
                    {ack.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{ack.meaning}</p>
                </div>
              ))}
            </div>
          </section>

          {/* v2 to FHIR */}
          <section>
            <h3 className="mb-2.5 text-xs font-semibold text-cyan-400">
              HL7 v2 → FHIR R4 Map
            </h3>
            <div className="overflow-hidden rounded-lg border border-slate-800 bg-[#0A0E16]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 bg-[#101827] text-[11px] text-slate-400">
                  <tr>
                    <th className="px-3 py-2 font-medium">v2 Field</th>
                    <th className="px-3 py-2 font-medium">FHIR Path</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {V2_TO_FHIR_CHEATSHEET.map((row) => (
                    <tr key={row.v2}>
                      <td className="px-3 py-2 font-mono text-amber-300">{row.v2}</td>
                      <td className="px-3 py-2 font-mono text-[11px] text-cyan-300">{row.fhir}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
            </>
          )}

          {tab === 'v28' && (
            <>
              {/* Escape Sequences */}
              <section>
                <h3 className="mb-2.5 text-xs font-semibold text-cyan-400">
                  Escape Sequences (HL7 v2.8 Ch. 2)
                </h3>
                <div className="divide-y divide-slate-800/80 rounded-lg border border-slate-800 bg-[#0A0E16]">
                  {V28_ESCAPE_SEQUENCES.map((e) => (
                    <div key={e.seq} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                      <div className="flex items-center gap-2.5">
                        <span className="rounded bg-slate-800 px-2 py-0.5 font-mono font-bold text-amber-300">
                          {e.seq}
                        </span>
                        <span className="text-slate-200">{e.name}</span>
                      </div>
                      <span className="font-mono text-sm font-bold text-cyan-300">{e.char}</span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Null vs Empty */}
              <section>
                <h3 className="mb-2.5 text-xs font-semibold text-cyan-400">
                  Null (|&quot;&quot;|) vs. Empty (||) Semantics
                </h3>
                <div className="space-y-2">
                  {V28_NULL_SEMANTICS.map((item) => (
                    <div
                      key={item.token}
                      className={`rounded-lg border px-3.5 py-2.5 ${
                        item.tone === 'rose'
                          ? 'border-rose-500/35 bg-rose-500/[0.06]'
                          : 'border-amber-500/35 bg-amber-500/[0.06]'
                      }`}
                    >
                      <p className="text-xs font-semibold text-slate-100">
                        <span
                          className={`mr-2 font-mono font-bold ${
                            item.tone === 'rose' ? 'text-rose-300' : 'text-amber-300'
                          }`}
                        >
                          {item.token}
                        </span>
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                        {item.meaning}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Enhanced & Application ACKs */}
              <section>
                <h3 className="mb-2.5 text-xs font-semibold text-cyan-400">
                  ACK Codes (Enhanced CA/CE/CR &amp; App AA/AE/AR)
                </h3>
                <div className="divide-y divide-slate-800/80 rounded-lg border border-slate-800 bg-[#0A0E16]">
                  {V28_ENHANCED_ACKS.map((a) => (
                    <div key={a.code} className="flex items-start gap-2.5 px-3.5 py-2 text-xs">
                      <span
                        className={`w-7 shrink-0 font-mono font-bold ${
                          a.tone === 'emerald'
                            ? 'text-emerald-400'
                            : a.tone === 'amber'
                              ? 'text-amber-400'
                              : 'text-rose-400'
                        }`}
                      >
                        {a.code}
                      </span>
                      <div className="min-w-0">
                        <p className="font-medium text-slate-200">{a.stage}</p>
                        <p className="text-[11px] text-slate-400">{a.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Composite Data Types */}
              <section>
                <h3 className="mb-2.5 text-xs font-semibold text-cyan-400">
                  Key Composite Data Types
                </h3>
                <div className="overflow-hidden rounded-lg border border-slate-800 bg-[#0A0E16]">
                  <table className="w-full text-left text-xs">
                    <tbody className="divide-y divide-slate-800/70">
                      {V28_COMPOSITE_TYPES.map((t) => (
                        <tr key={t.code}>
                          <td className="px-3 py-2 align-top font-mono font-bold text-cyan-300">
                            {t.code}
                          </td>
                          <td className="px-3 py-2">
                            <p className="font-medium text-slate-200">{t.name}</p>
                            <p className="font-mono text-[10px] text-slate-400">{t.pattern}</p>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Batch Framing */}
              <section>
                <h3 className="mb-2.5 text-xs font-semibold text-cyan-400">
                  Batch Framing (FHS / BHS / BTS / FTS)
                </h3>
                <div className="divide-y divide-slate-800/80 rounded-lg border border-slate-800 bg-[#0A0E16]">
                  {V28_BATCH_FRAMING.map((b) => (
                    <div key={b.seg} className="flex items-start gap-3 px-3.5 py-2 text-xs">
                      <span className="font-mono font-bold text-emerald-300">{b.seg}</span>
                      <span className="text-[11px] text-slate-300">{b.role}</span>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {tab === 'fhir' && (
            <>
              {/* Exam Competency Weights */}
              <section>
                <h3 className="mb-2.5 text-xs font-semibold text-cyan-400">
                  FHIR R4 Exam Competency Weights
                </h3>
                <div className="space-y-2.5 rounded-lg border border-slate-800 bg-[#0A0E16] p-3.5">
                  {FHIR_EXAM_WEIGHTS.map((w) => (
                    <div key={w.domain} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-200">{w.domain}</span>
                        <span className="font-mono text-[11px] font-semibold text-cyan-300 tabular-nums">
                          {w.weight}
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400"
                          style={{ width: `${Math.min(100, w.pct * 2.6)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Terminology Binding Strengths */}
              <section>
                <h3 className="mb-2.5 text-xs font-semibold text-cyan-400">
                  Terminology Binding Strengths
                </h3>
                <div className="divide-y divide-slate-800/80 rounded-lg border border-slate-800 bg-[#0A0E16]">
                  {FHIR_BINDING_STRENGTHS.map((b) => (
                    <div key={b.level} className="px-3.5 py-2.5 text-xs">
                      <p
                        className={`font-mono font-bold ${
                          b.tone === 'rose'
                            ? 'text-rose-400'
                            : b.tone === 'amber'
                              ? 'text-amber-300'
                              : b.tone === 'cyan'
                                ? 'text-cyan-300'
                                : 'text-slate-300'
                        }`}
                      >
                        {b.level}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">{b.rule}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* HTTP Status Codes */}
              <section>
                <h3 className="mb-2.5 text-xs font-semibold text-cyan-400">
                  FHIR REST HTTP Status Codes
                </h3>
                <div className="divide-y divide-slate-800/80 rounded-lg border border-slate-800 bg-[#0A0E16]">
                  {FHIR_HTTP_STATUS_CODES.map((s) => (
                    <div key={s.code} className="flex items-start gap-3 px-3.5 py-2.5 text-xs">
                      <span
                        className={`font-mono font-bold tabular-nums ${
                          s.tone === 'rose'
                            ? 'text-rose-400'
                            : s.tone === 'amber'
                              ? 'text-amber-300'
                              : 'text-slate-300'
                        }`}
                      >
                        {s.code}
                      </span>
                      <div className="min-w-0">
                        <p className="font-medium text-slate-200">{s.label}</p>
                        <p className="text-[11px] text-slate-400">{s.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
