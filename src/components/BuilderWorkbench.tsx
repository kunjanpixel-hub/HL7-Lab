import { useState } from 'react';
import { CheckCircle2, RotateCcw, Send, XCircle } from 'lucide-react';
import type { BuilderMission } from '../types/hl7';
import { assembleBuilderMessage } from '../utils/hl7Parser';
import { buildEngineLogModel } from '../utils/engineLog';
import {
  PayloadViewToggle,
  RealWorldEngineLog,
  type PayloadViewMode,
} from './RealWorldEngineLog';

interface BuilderWorkbenchProps {
  mission: BuilderMission;
  hintActive: boolean;
  solved: boolean;
  onAttempt: (result: {
    isCorrect: boolean;
    ackCode: 'AA' | 'AE' | 'AR';
    statusMessage: string;
    feedbackTitle: string;
    feedbackDetail: string;
  }) => void;
  onTick?: () => void;
}

export function BuilderWorkbench({
  mission,
  hintActive,
  solved,
  onAttempt,
  onTick,
}: BuilderWorkbenchProps) {
  const [slotValues, setSlotValues] = useState<Record<string, string>>({});
  const [activeSlotId, setActiveSlotId] = useState<string>(mission.slots[0]?.id ?? '');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [slotResults, setSlotResults] = useState<Record<string, 'ok' | 'bad'>>({});
  const [viewMode, setViewMode] = useState<PayloadViewMode>('xray');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lastErrorField, setLastErrorField] = useState<string | undefined>(undefined);

  const allFilled = mission.slots.every((s) => (slotValues[s.id] ?? '').length > 0);
  const assembled = assembleBuilderMessage(mission.templateLines, slotValues);

  const handleAssignToken = (tokenValue: string) => {
    if (solved || !activeSlotId) return;
    onTick?.();
    setValidationError(null);
    setSlotResults({});
    const next = { ...slotValues, [activeSlotId]: tokenValue };
    setSlotValues(next);

    // Auto-advance to the next empty slot for fast, fluid play
    const nextEmpty = mission.slots.find((s) => s.id !== activeSlotId && !(next[s.id] ?? '').length);
    if (nextEmpty) {
      setActiveSlotId(nextEmpty.id);
    }
  };

  const handleClear = () => {
    setSlotValues({});
    setSlotResults({});
    setValidationError(null);
    setActiveSlotId(mission.slots[0]?.id ?? '');
  };

  const handleValidate = () => {
    if (!allFilled) {
      setValidationError('Fill every highlighted slot before sending through the pipeline.');
      return;
    }

    const results: Record<string, 'ok' | 'bad'> = {};
    const wrongSlots: string[] = [];
    for (const slot of mission.slots) {
      if (slotValues[slot.id] === slot.expectedValue) {
        results[slot.id] = 'ok';
      } else {
        results[slot.id] = 'bad';
        wrongSlots.push(`${slot.fieldCode} (${slot.label})`);
      }
    }
    setSlotResults(results);

    if (wrongSlots.length === 0) {
      setValidationError(null);
      onAttempt({
        isCorrect: true,
        ackCode: 'AA',
        statusMessage: `ACK (AA) · Valid ${mission.code} message accepted downstream`,
        feedbackTitle: `${mission.code} Assembled Cleanly`,
        feedbackDetail: 'Every field, pipe, and caret delimiter matches the receiving spec.',
      });
    } else {
      const msg = `Mismatch in ${wrongSlots.join(', ')}. Inspect the clinical fact sheet and swap the flagged token(s).`;
      setValidationError(msg);
      const firstBadSlot = mission.slots.find((s) => results[s.id] === 'bad');
      setFailedAttempts((c) => c + 1);
      setLastErrorField(firstBadSlot?.fieldCode);
      setActiveSlotId(firstBadSlot?.id ?? mission.slots[0].id);
      onAttempt({
        isCorrect: false,
        ackCode: 'AE',
        statusMessage: `NAK (AE) · Validation failed on ${wrongSlots[0]}`,
        feedbackTitle: 'Field Validation Failed',
        feedbackDetail: msg,
      });
    }
  };

  const renderTemplateLine = (line: string, lineIdx: number) => {
    const parts = line.split(/(\{\{[a-zA-Z0-9_-]+\}\})/g);
    const segId = line.slice(0, 3);
    return (
      <div
        key={lineIdx}
        className="flex flex-wrap items-center gap-y-1.5 border-b border-slate-800/60 py-2.5 font-mono text-xs last:border-b-0 sm:text-[13px]"
      >
        {parts.map((part, pIdx) => {
          const match = part.match(/^\{\{([a-zA-Z0-9_-]+)\}\}$/);
          if (!match) {
            return (
              <span
                key={pIdx}
                className={
                  pIdx === 0 && part.startsWith(segId)
                    ? 'text-slate-300'
                    : 'text-slate-300'
                }
              >
                {part.split(/(\||\^)/).map((chunk, cIdx) => {
                  if (chunk === '|') {
                    return (
                      <span key={cIdx} className="px-[1px] text-slate-600">
                        |
                      </span>
                    );
                  }
                  if (chunk === '^') {
                    return (
                      <span key={cIdx} className="text-amber-400/90">
                        ^
                      </span>
                    );
                  }
                  if (pIdx === 0 && cIdx === 0 && chunk === segId) {
                    return (
                      <span key={cIdx} className="font-bold text-cyan-400">
                        {chunk}
                      </span>
                    );
                  }
                  return <span key={cIdx}>{chunk}</span>;
                })}
              </span>
            );
          }

          const slotId = match[1];
          const slot = mission.slots.find((s) => s.id === slotId);
          if (!slot) return null;
          const val = slotValues[slotId];
          const isActive = activeSlotId === slotId && !solved;
          const status = slotResults[slotId];

          return (
            <button
              key={pIdx}
              type="button"
              onClick={() => {
                if (!solved) {
                  onTick?.();
                  setActiveSlotId(slotId);
                }
              }}
              className={`mx-1 inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                status === 'ok' || solved
                  ? 'border-emerald-500/70 bg-emerald-500/15 text-emerald-200'
                  : status === 'bad'
                    ? 'border-rose-500/70 bg-rose-500/15 text-rose-200'
                    : isActive
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100 ring-1 ring-cyan-400/50'
                      : val
                        ? 'border-slate-600 bg-slate-800/80 text-slate-100 hover:border-cyan-400/60'
                        : 'border-dashed border-slate-600 bg-slate-900/60 text-slate-400 hover:border-cyan-400/60 hover:text-cyan-200'
              }`}
            >
              <span className="text-[10px] opacity-75">{slot.fieldCode}</span>
              <span>{val || 'Select token'}</span>
            </button>
          );
        })}
      </div>
    );
  };

  const activeSlot = mission.slots.find((s) => s.id === activeSlotId);

  return (
    <div className="space-y-5">
      {/* Clinical Intake Fact Sheet */}
      <div className="rounded-xl border border-slate-800 bg-[#0F1623] p-4">
        <p className="mb-2.5 text-xs font-semibold text-slate-300">Clinical Chart Facts</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {mission.clinicalFactSheet.map((fact) => (
            <div key={fact.label} className="min-w-0 border-l border-slate-800 pl-3 first:border-l-0 first:pl-0">
              <p className="text-[11px] text-slate-400">{fact.label}</p>
              <p className="mt-0.5 truncate text-xs font-semibold text-slate-100 sm:text-sm">
                {fact.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* View Toggle Tabs: LiveLab X-Ray | Real-World Engine Log */}
      {(() => {
        const engineLog = buildEngineLogModel(mission, {
          solved,
          ackCode: solved ? 'AA' : failedAttempts > 0 ? 'AE' : undefined,
          statusText: solved
            ? `${mission.code} validated and transmitted downstream`
            : validationError ?? undefined,
          failedAttempts,
          liveMessage: assembled,
          errorFieldCode: lastErrorField,
        });
        return (
          <div className="space-y-3">
            <PayloadViewToggle
              mode={viewMode}
              onChange={setViewMode}
              engineStatus={engineLog.status}
              errorCount={engineLog.errorCount}
            />

            {viewMode === 'xray' ? (
              <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0A0E16]">
                <div className="flex items-center justify-between border-b border-slate-800/80 bg-[#0E1420] px-4 py-2.5">
                  <span className="font-mono text-xs font-medium text-slate-300">
                    {mission.code} · Message Assembly
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {mission.slots.filter((s) => Boolean(slotValues[s.id])).length}/{mission.slots.length} slots filled
                  </span>
                </div>
                <div className="overflow-x-auto px-4 py-2">
                  {mission.templateLines.map(renderTemplateLine)}
                </div>
              </div>
            ) : (
              <RealWorldEngineLog model={engineLog} />
            )}
          </div>
        );
      })()}

      {/* Token Bank & Actions */}
      <div className="rounded-xl border border-slate-800 bg-[#0F1623] p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs sm:text-sm">
            {activeSlot && !solved ? (
              <span className="text-slate-200">
                Choose token for{' '}
                <span className="font-mono font-semibold text-cyan-400">
                  {activeSlot.fieldCode}
                </span>{' '}
                <span className="text-slate-400">({activeSlot.label})</span>
                {hintActive && (
                  <span className="ml-2 text-xs text-amber-300">· Hint: {activeSlot.hint}</span>
                )}
              </span>
            ) : (
              <span className="font-medium text-emerald-300">All slots validated and accepted.</span>
            )}
          </div>
          {!solved && (
            <button
              type="button"
              onClick={handleClear}
              className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-slate-200"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset slots
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {mission.tokens.map((tok) => {
            const isAssigned = Object.values(slotValues).includes(tok.value);
            return (
              <button
                key={tok.id}
                type="button"
                disabled={solved}
                onClick={() => handleAssignToken(tok.value)}
                className={`rounded-lg border px-3 py-2 font-mono text-xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  isAssigned
                    ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-200'
                    : 'border-slate-700/80 bg-[#131D2E] text-slate-100 hover:border-cyan-400/70 hover:bg-[#17243A]'
                } disabled:opacity-50`}
              >
                {tok.display}
              </button>
            );
          })}
        </div>

        {validationError && (
          <div
            role="status"
            className="animate-fade-lift mt-4 flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/[0.08] px-3.5 py-2.5 text-xs text-amber-200"
          >
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            <span>{validationError}</span>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/70 pt-4">
          <div className="min-w-0 flex-1 truncate font-mono text-[11px] text-slate-500">
            Preview: {assembled.split('\n')[0]}
          </div>

          {!solved ? (
            <button
              type="button"
              onClick={handleValidate}
              className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              Send Through Pipeline
            </button>
          ) : (
            <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              ACK (AA) Verified
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
