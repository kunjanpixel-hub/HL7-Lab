import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Code2,
  XCircle,
} from 'lucide-react';
import type { ScenarioMission, ScenarioOption } from '../types/hl7';
import { buildEngineLogModel } from '../utils/engineLog';
import {
  PayloadViewToggle,
  RealWorldEngineLog,
  type PayloadViewMode,
} from './RealWorldEngineLog';

interface ScenarioWorkbenchProps {
  mission: ScenarioMission;
  hintActive: boolean;
  solved: boolean;
  onTick?: () => void;
  onAttempt: (result: {
    isCorrect: boolean;
    ackCode: 'AA' | 'AE' | 'AR';
    statusMessage: string;
    feedbackTitle: string;
    feedbackDetail: string;
  }) => void;
}

export function ScenarioWorkbench({
  mission,
  hintActive,
  solved,
  onTick,
  onAttempt,
}: ScenarioWorkbenchProps) {
  const [viewMode, setViewMode] = useState<PayloadViewMode>('xray');
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [displayPayload, setDisplayPayload] = useState<string>(mission.payload);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lastAckCode, setLastAckCode] = useState<'AA' | 'AE' | 'AR' | undefined>(undefined);
  const [lastEngineText, setLastEngineText] = useState<string | undefined>(undefined);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    ackCode: 'AA' | 'AE' | 'AR';
    title: string;
    detail: string;
    impact: string;
  } | null>(null);

  const handleSelectOption = (option: ScenarioOption) => {
    onTick?.();
    setSelectedOptionId(option.id);
    if (option.patchedPayload) {
      setDisplayPayload(option.patchedPayload);
    }
    setFeedback({
      isCorrect: option.isCorrect,
      ackCode: option.ackCode,
      title: option.feedbackTitle,
      detail: option.feedbackDetail,
      impact: option.hospitalImpact,
    });
    if (!option.isCorrect) {
      setFailedAttempts((c) => c + 1);
    }
    setLastAckCode(option.ackCode);
    setLastEngineText(option.feedbackTitle);

    onAttempt({
      isCorrect: option.isCorrect,
      ackCode: option.ackCode,
      statusMessage: option.isCorrect
        ? `ACK (${option.ackCode}) · ${option.feedbackTitle}`
        : `NAK (${option.ackCode}) · ${option.feedbackTitle}`,
      feedbackTitle: option.feedbackTitle,
      feedbackDetail: option.feedbackDetail,
    });
  };

  const engineLog = buildEngineLogModel(mission, {
    solved,
    ackCode: lastAckCode,
    statusText: lastEngineText,
    failedAttempts,
    liveMessage: displayPayload,
    errorFieldCode: mission.brokenFieldCode,
  });

  const renderPayloadCard = () => {
    if (mission.payloadLang === 'spec' && mission.specRows && !solved) {
      return (
        <div
          className={`overflow-hidden rounded-xl border bg-[#0A0E16] ${
            hintActive ? 'animate-hint-ring border-amber-400/70' : 'border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-800/80 bg-[#0E1420] px-4 py-2.5">
            <span className="flex items-center gap-2 font-mono text-xs font-medium text-slate-300">
              <Code2 className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
              {mission.payloadTitle}
            </span>
            <span className="font-mono text-[11px] text-rose-300">DIFF CHECK</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left font-mono text-xs">
              <thead className="border-b border-slate-800/80 bg-[#0B101A] text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2 font-semibold">Parameter</th>
                  <th className="px-4 py-2 font-semibold">Test / UAT</th>
                  <th className="px-4 py-2 font-semibold">Production</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {mission.specRows.map((row) => (
                  <tr
                    key={row.field}
                    className={
                      row.mismatch ? 'bg-rose-500/[0.09] text-rose-100' : 'text-slate-300'
                    }
                  >
                    <td className="px-4 py-2.5 font-semibold text-slate-200">{row.field}</td>
                    <td className="px-4 py-2.5">{row.testEnv}</td>
                    <td
                      className={`px-4 py-2.5 font-semibold ${
                        row.mismatch ? 'text-rose-300' : 'text-emerald-300'
                      }`}
                    >
                      {row.prodEnv}
                      {row.mismatch && (
                        <span className="ml-2 text-[10px] uppercase tracking-wider text-rose-400">
                          Blocker
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    return (
      <div
        className={`overflow-hidden rounded-xl border bg-[#0A0E16] ${
          solved
            ? 'border-emerald-500/45'
            : hintActive
              ? 'animate-hint-ring border-amber-400/70'
              : 'border-slate-800'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800/80 bg-[#0E1420] px-4 py-2.5">
          <span className="flex items-center gap-2 font-mono text-xs font-medium text-slate-300">
            <Code2 className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
            {mission.payloadTitle}
          </span>
          <span className="font-mono text-[11px] uppercase text-slate-400">
            {solved ? 'RESOLVED · OK' : mission.payloadLang}
          </span>
        </div>
        <pre
          className={`overflow-x-auto px-4 py-4 font-mono text-xs leading-6 sm:text-[13px] ${
            solved ? 'text-emerald-200' : 'text-slate-200'
          }`}
        >
          {displayPayload}
        </pre>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Live Alert Banner before fix */}
      {!solved && (
        <div
          className={`flex flex-col gap-1.5 rounded-xl border px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
            mission.initialNak.code === 'AR'
              ? 'border-rose-500/35 bg-rose-500/[0.07]'
              : 'border-amber-500/35 bg-amber-500/[0.07]'
          }`}
        >
          <div className="flex items-start gap-2.5 sm:items-center">
            {mission.initialNak.code === 'AR' ? (
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400 sm:mt-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400 sm:mt-0" aria-hidden="true" />
            )}
            <div className="text-xs sm:text-sm">
              <span
                className={`font-mono font-bold ${
                  mission.initialNak.code === 'AR' ? 'text-rose-300' : 'text-amber-300'
                }`}
              >
                {mission.initialNak.code}
              </span>
              <span className="mx-2 text-slate-600">·</span>
              <span className="text-slate-200">{mission.initialNak.message}</span>
            </div>
          </div>
          <span className="font-mono text-[11px] text-slate-400 whitespace-nowrap">
            from {mission.initialNak.sourceSystem}
          </span>
        </div>
      )}

      {/* View Toggle Tabs: LiveLab X-Ray | Real-World Engine Log */}
      <div className="space-y-3">
        <PayloadViewToggle
          mode={viewMode}
          onChange={setViewMode}
          engineStatus={engineLog.status}
          errorCount={engineLog.errorCount}
        />

        {viewMode === 'xray' ? (
          renderPayloadCard()
        ) : (
          <RealWorldEngineLog model={engineLog} />
        )}
      </div>

      {/* Decision / Fix Panel */}
      <div className="rounded-xl border border-slate-800 bg-[#0F1623] p-4 sm:p-5">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-100">{mission.patchPrompt}</h3>
          <span className="font-mono text-xs text-slate-400">
            Target: <span className="text-cyan-400">{mission.brokenFieldCode}</span>
          </span>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3">
          {mission.options.map((opt) => {
            const isSelected = selectedOptionId === opt.id;
            const isSuccessState = isSelected && opt.isCorrect;
            const isErrorState = isSelected && !opt.isCorrect;

            return (
              <button
                key={opt.id}
                type="button"
                disabled={solved && !opt.isCorrect}
                onClick={() => handleSelectOption(opt)}
                className={`group flex flex-col items-start justify-between gap-2 rounded-lg border px-3.5 py-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  isSuccessState
                    ? 'border-emerald-500/70 bg-emerald-500/12 text-emerald-100'
                    : isErrorState
                      ? opt.ackCode === 'AR'
                        ? 'border-rose-500/60 bg-rose-500/10 text-rose-100'
                        : 'border-amber-500/60 bg-amber-500/10 text-amber-100'
                      : solved
                        ? 'border-slate-800/60 bg-slate-900/30 text-slate-500 opacity-60'
                        : 'border-slate-800 bg-[#121B2B] text-slate-200 hover:border-cyan-500/60 hover:bg-[#152236]'
                }`}
              >
                <span className="font-mono text-xs font-medium leading-snug break-words">
                  {opt.label}
                </span>
                <span className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 group-hover:text-cyan-300">
                  {isSuccessState ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      <span className="text-emerald-300">Verified AA</span>
                    </>
                  ) : isErrorState ? (
                    <>
                      <XCircle
                        className={`h-3.5 w-3.5 ${
                          opt.ackCode === 'AR' ? 'text-rose-400' : 'text-amber-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span
                        className={
                          opt.ackCode === 'AR' ? 'text-rose-300' : 'text-amber-300'
                        }
                      >
                        Triggered {opt.ackCode}
                      </span>
                    </>
                  ) : (
                    <>
                      <span>Apply &amp; Resend</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Instant Feedback Readout */}
        {feedback && (
          <div
            role="status"
            className={`animate-fade-lift mt-4 rounded-lg border px-4 py-3 ${
              feedback.isCorrect
                ? 'border-emerald-500/40 bg-emerald-500/[0.08]'
                : feedback.ackCode === 'AR'
                  ? 'border-rose-500/40 bg-rose-500/[0.08]'
                  : 'border-amber-500/40 bg-amber-500/[0.08]'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.isCorrect ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              ) : (
                <AlertTriangle
                  className={`h-4 w-4 ${
                    feedback.ackCode === 'AR' ? 'text-rose-400' : 'text-amber-400'
                  }`}
                  aria-hidden="true"
                />
              )}
              <span className="text-xs font-semibold text-slate-100 sm:text-sm">
                {feedback.title}
              </span>
              <span className="text-slate-600">·</span>
              <span
                className={`font-mono text-xs font-bold ${
                  feedback.isCorrect
                    ? 'text-emerald-300'
                    : feedback.ackCode === 'AR'
                      ? 'text-rose-300'
                      : 'text-amber-300'
                }`}
              >
                ACK: {feedback.ackCode}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{feedback.detail}</p>
            <p className="mt-1 text-xs text-slate-400">
              <span className="font-semibold text-slate-200">Workflow impact:</span>{' '}
              {feedback.impact}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
