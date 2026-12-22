import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Send,
  XCircle,
} from 'lucide-react';
import type { TriageMission, TriageOption } from '../types/hl7';
import { patchFieldValue } from '../utils/hl7Parser';
import { buildEngineLogModel } from '../utils/engineLog';
import { InteractiveHL7Viewer } from './InteractiveHL7Viewer';
import {
  PayloadViewToggle,
  RealWorldEngineLog,
  type PayloadViewMode,
} from './RealWorldEngineLog';

interface TriageWorkbenchProps {
  mission: TriageMission;
  hintActive: boolean;
  onAttempt: (result: {
    isCorrect: boolean;
    ackCode: 'AA' | 'AE' | 'AR';
    statusMessage: string;
    feedbackTitle: string;
    feedbackDetail: string;
    hospitalImpact: string;
  }) => void;
  solved: boolean;
  onTick?: () => void;
}

export function TriageWorkbench({
  mission,
  hintActive,
  onAttempt,
  solved,
  onTick,
}: TriageWorkbenchProps) {
  const [liveMessage, setLiveMessage] = useState(mission.message);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [customVal, setCustomVal] = useState('');
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    ackCode: 'AA' | 'AE' | 'AR';
    title: string;
    detail: string;
    impact: string;
  } | null>(null);
  const [resolvedField, setResolvedField] = useState<string | undefined>(undefined);
  const [viewMode, setViewMode] = useState<PayloadViewMode>('xray');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lastAckCode, setLastAckCode] = useState<'AA' | 'AE' | 'AR' | undefined>(
    undefined
  );
  const [lastEngineText, setLastEngineText] = useState<string | undefined>(undefined);

  const handleSelectOption = (option: TriageOption) => {
    setSelectedOptionId(option.id);
    const patched =
      mission.brokenFieldCode === 'MSA-1'
        ? option.isCorrect
          ? liveMessage.replace('|AR|', '|AA|').replace(
              'Unsupported HL7 version "2.1" in MSH-12 — expected 2.5.1',
              'Message accepted — MSH-12=2.5.1 verified'
            )
          : liveMessage
        : patchFieldValue(liveMessage, mission.brokenFieldCode, option.value);

    setLiveMessage(patched);
    setFeedback({
      isCorrect: option.isCorrect,
      ackCode: option.ackCode,
      title: option.feedbackTitle,
      detail: option.feedbackDetail,
      impact: option.hospitalImpact,
    });

    if (option.isCorrect) {
      setResolvedField(mission.brokenFieldCode);
    } else {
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
      hospitalImpact: option.hospitalImpact,
    });
  };

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!mission.customInput) return;
    const trimmed = customVal.trim();
    if (!trimmed) return;
    const res = mission.customInput.validate(trimmed);
    const patched = patchFieldValue(liveMessage, mission.brokenFieldCode, trimmed);
    setLiveMessage(patched);
    setSelectedOptionId('custom');
    setFeedback({
      isCorrect: res.ok,
      ackCode: res.ackCode,
      title: res.feedbackTitle,
      detail: res.feedbackDetail,
      impact: res.ok
        ? 'Engine parses the compliant timestamp and routes the feed downstream.'
        : 'Fix the format to unblock Mirth Connect validation.',
    });
    if (res.ok) {
      setResolvedField(mission.brokenFieldCode);
    } else {
      setFailedAttempts((c) => c + 1);
    }
    setLastAckCode(res.ackCode);
    setLastEngineText(res.feedbackTitle);
    onAttempt({
      isCorrect: res.ok,
      ackCode: res.ackCode,
      statusMessage: res.ok
        ? `ACK (${res.ackCode}) · ${res.feedbackTitle}`
        : `NAK (${res.ackCode}) · ${res.feedbackTitle}`,
      feedbackTitle: res.feedbackTitle,
      feedbackDetail: res.feedbackDetail,
      hospitalImpact: res.ok
        ? 'Engine parses the compliant timestamp and routes the feed downstream.'
        : 'Fix the format to unblock Mirth Connect validation.',
    });
  };

  return (
    <div className="space-y-5">
      {/* Live NAK Alert Banner */}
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
      {(() => {
        const engineLog = buildEngineLogModel(mission, {
          solved,
          ackCode: lastAckCode,
          statusText: lastEngineText,
          failedAttempts,
          liveMessage,
          errorFieldCode: mission.brokenFieldCode,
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
              <InteractiveHL7Viewer
                message={liveMessage}
                brokenFieldCode={mission.brokenFieldCode}
                relatedFieldCodes={mission.relatedFieldCodes}
                hintActive={hintActive}
                resolvedFieldCode={resolvedField}
                onFieldClick={() => onTick?.()}
                title={`${mission.code} · Live Payload`}
              />
            ) : (
              <RealWorldEngineLog model={engineLog} />
            )}
          </div>
        );
      })()}

      {/* Patch Control Panel */}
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
                <span className="font-mono text-xs font-medium leading-snug break-all sm:text-[13px]">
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

        {/* Optional custom timestamp input for ADT^A08 */}
        {mission.customInput && !solved && (
          <form onSubmit={handleCustomSubmit} className="mt-4 flex flex-col gap-2 border-t border-slate-800/70 pt-4 sm:flex-row">
            <label htmlFor="custom-hl7-input" className="sr-only">
              Custom value for {mission.brokenFieldCode}
            </label>
            <input
              id="custom-hl7-input"
              type="text"
              value={customVal}
              onChange={(e) => setCustomVal(e.target.value)}
              placeholder={mission.customInput.placeholder}
              className="flex-1 rounded-lg border border-slate-700/80 bg-[#0A0E16] px-3 py-2 font-mono text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400"
            />
            <button
              type="submit"
              className="flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-cyan-500/50 bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-cyan-200 transition-colors hover:bg-cyan-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              Test Value
            </button>
          </form>
        )}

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
              <span className="font-semibold text-slate-200">Workflow impact:</span> {feedback.impact}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
