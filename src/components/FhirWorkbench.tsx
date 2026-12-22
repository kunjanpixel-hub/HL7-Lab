import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import type { FhirMission } from '../types/hl7';
import { buildEngineLogModel } from '../utils/engineLog';
import { getJsonBlockLineIndices, matchesMappingFieldCode } from '../utils/fhirHighlight';
import {
  PayloadViewToggle,
  RealWorldEngineLog,
  type PayloadViewMode,
} from './RealWorldEngineLog';

interface FhirWorkbenchProps {
  mission: FhirMission;
  hintActive: boolean;
  solved: boolean;
  onAttempt: (result: {
    isCorrect: boolean;
    ackCode: 'AA' | 'AE' | 'AR';
    statusMessage: string;
    feedbackTitle: string;
    feedbackDetail: string;
    isFinalComplete?: boolean;
  }) => void;
}

export function FhirWorkbench({
  mission,
  hintActive,
  solved,
  onAttempt,
}: FhirWorkbenchProps) {
  const [activeId, setActiveId] = useState<string>(mission.mappings[0]?.id ?? '');
  const [hoveredMappingId, setHoveredMappingId] = useState<string | null>(null);
  const [matched, setMatched] = useState<Record<string, string>>({});
  const [inlineMsg, setInlineMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [viewMode, setViewMode] = useState<PayloadViewMode>('xray');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lastErrorField, setLastErrorField] = useState<string | undefined>(undefined);
  const [lastStatusText, setLastStatusText] = useState<string | undefined>(undefined);

  const activeMapping = mission.mappings.find((m) => m.id === activeId);
  const inspectedMapping =
    mission.mappings.find((m) => m.id === hoveredMappingId) ?? activeMapping;

  const matchedPaths = new Set(Object.values(matched));
  const jsonLines = useMemo(
    () => JSON.stringify(mission.fhirJson, null, 2).split('\n'),
    [mission.fhirJson]
  );

  // Highlight the full JSON block for whichever HL7 field is hovered or active
  // (when matched or hovered, users can inspect cardinality + terminology live!)
  const inspectedTarget = useMemo(() => {
    if (!inspectedMapping) return null;
    return (
      mission.targetOptions.find((t) => t.path === inspectedMapping.correctFhirPath) ??
      null
    );
  }, [inspectedMapping, mission.targetOptions]);

  const isInspectedRevealed = Boolean(
    inspectedMapping && (solved || matched[inspectedMapping.id] || hintActive)
  );

  const activeHighlightLines = useMemo(() => {
    if (!inspectedTarget || !isInspectedRevealed) return new Set<number>();
    return getJsonBlockLineIndices(jsonLines, inspectedTarget.jsonKeys);
  }, [inspectedTarget, isInspectedRevealed, jsonLines]);

  const mappedLineSet = useMemo(() => {
    const keys = mission.targetOptions
      .filter((t) => matchedPaths.has(t.path))
      .flatMap((t) => t.jsonKeys);
    return getJsonBlockLineIndices(jsonLines, keys);
  }, [jsonLines, mission.targetOptions, matched]);

  // Parse the single sample HL7 v2 segment into clickable/hoverable tokens
  const parsedTokens = useMemo(() => {
    const rawParts = mission.sampleMessage.split('|');
    const segId = rawParts[0] ?? 'PID';
    return rawParts.slice(1).map((value, idx) => {
      const fieldCode = `${segId}-${idx + 1}`;
      const matchedMapping = mission.mappings.find((m) =>
        matchesMappingFieldCode(m.v2FieldCode, fieldCode)
      );
      return { fieldCode, value, mapping: matchedMapping ?? null };
    });
  }, [mission.sampleMessage, mission.mappings]);

  const handleSelectTarget = (targetPath: string) => {
    if (!activeMapping || solved) return;
    if (matched[activeMapping.id]) return;

    if (activeMapping.correctFhirPath === targetPath) {
      const nextMatched = { ...matched, [activeMapping.id]: targetPath };
      setMatched(nextMatched);
      setInlineMsg({
        ok: true,
        text: `${activeMapping.v2FieldCode} → ${targetPath}: ${activeMapping.explanation}`,
      });

      const allDone = mission.mappings.every((m) => Boolean(nextMatched[m.id]));
      if (allDone) {
        onAttempt({
          isCorrect: true,
          ackCode: 'AA',
          statusMessage: `ACK (AA) · All ${mission.mappings.length} fields mapped to FHIR ${mission.resourceType}`,
          feedbackTitle: `${mission.resourceType} Resource Complete`,
          feedbackDetail: 'Legacy pipe segments now transform accurately into FHIR R4 JSON.',
          isFinalComplete: true,
        });
      } else {
        const nextUnmatched = mission.mappings.find((m) => !nextMatched[m.id]);
        if (nextUnmatched) setActiveId(nextUnmatched.id);
      }
    } else {
      setFailedAttempts((c) => c + 1);
      setLastErrorField(activeMapping.v2FieldCode);
      setLastStatusText(`Mapping mismatch: ${activeMapping.v2FieldCode} -> ${targetPath}`);
      setInlineMsg({
        ok: false,
        text: `${activeMapping.v2FieldCode} (${activeMapping.v2Label}) does not map to ${targetPath}. Try another JSON property.`,
      });
      onAttempt({
        isCorrect: false,
        ackCode: 'AE',
        statusMessage: `NAK (AE) · Mapping mismatch for ${activeMapping.v2FieldCode}`,
        feedbackTitle: 'Mapping Mismatch',
        feedbackDetail: `${activeMapping.v2FieldCode} cannot map to ${targetPath}.`,
        isFinalComplete: false,
      });
    }
  };

  const engineLog = buildEngineLogModel(mission, {
    solved,
    ackCode: solved ? 'AA' : failedAttempts > 0 ? 'AE' : undefined,
    statusText: solved
      ? `All ${mission.mappings.length} fields mapped to FHIR ${mission.resourceType}`
      : lastStatusText,
    failedAttempts,
    liveMessage: mission.sampleMessage,
    errorFieldCode: lastErrorField,
  });

  return (
    <div className="space-y-5">
      {/* View Toggle Tabs: LiveLab X-Ray | Real-World Engine Log */}
      <div className="space-y-3">
        <PayloadViewToggle
          mode={viewMode}
          onChange={setViewMode}
          engineStatus={engineLog.status}
          errorCount={engineLog.errorCount}
        />

        {viewMode === 'engine-log' && <RealWorldEngineLog model={engineLog} />}
      </div>

      {/* Live Side-by-Side Split View: HL7 v2 Payload (left) <-> FHIR R4 JSON Resource (right) */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* LEFT COLUMN: Interactive HL7 v2 Payload + Field Selector */}
        <div className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-[#0F1623] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-100">
              HL7 v2 Payload
            </h3>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              {Object.keys(matched).length}/{mission.mappings.length} mapped
            </span>
          </div>

          {/* Clickable / Hoverable Pipe-Delimited HL7 Segment Bar */}
          <div className="overflow-x-auto rounded-lg border border-slate-800 bg-[#0A0E16] px-3 py-2.5 font-mono text-xs leading-6">
            <div className="flex flex-wrap items-center gap-y-1">
              <span className="font-bold text-cyan-400">
                {mission.sampleMessage.split('|')[0]}
              </span>
              {parsedTokens.map((tok) => {
                const isInteractive = Boolean(tok.mapping);
                const isMapped = tok.mapping ? Boolean(matched[tok.mapping.id]) : false;
                const isHighlighted =
                  tok.mapping &&
                  (hoveredMappingId === tok.mapping.id || activeId === tok.mapping.id);

                return (
                  <span key={tok.fieldCode} className="inline-flex items-center">
                    <span className="px-0.5 text-slate-600">|</span>
                    {isInteractive && tok.mapping ? (
                      <button
                        type="button"
                        onMouseEnter={() => setHoveredMappingId(tok.mapping!.id)}
                        onMouseLeave={() => setHoveredMappingId(null)}
                        onFocus={() => setHoveredMappingId(tok.mapping!.id)}
                        onBlur={() => setHoveredMappingId(null)}
                        onClick={() => setActiveId(tok.mapping!.id)}
                        title={`${tok.fieldCode}: ${tok.mapping.v2Label}`}
                        className={`rounded px-1.5 py-0.5 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400 ${
                          isMapped
                            ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/40'
                            : isHighlighted
                              ? 'bg-cyan-500/25 text-cyan-100 ring-1 ring-cyan-400/70'
                              : 'bg-slate-800/80 text-slate-200 hover:bg-cyan-500/15 hover:text-cyan-200'
                        }`}
                      >
                        {tok.value || ' '}
                      </button>
                    ) : (
                      <span className="text-slate-500">{tok.value}</span>
                    )}
                  </span>
                );
              })}
            </div>
            <p className="mt-2 text-[10px] font-sans text-slate-500">
              Hover or click any highlighted HL7 field to spotlight its FHIR R4 JSON block.
            </p>
          </div>

          {/* 1. Select HL7 v2 Field Cards */}
          <div className="space-y-2">
            {mission.mappings.map((item) => {
              const isMatched = Boolean(matched[item.id]);
              const isActive = activeId === item.id && !isMatched;
              const isHovered = hoveredMappingId === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setHoveredMappingId(item.id)}
                  onMouseLeave={() => setHoveredMappingId(null)}
                  onFocus={() => setHoveredMappingId(item.id)}
                  onBlur={() => setHoveredMappingId(null)}
                  onClick={() => setActiveId(item.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                    isMatched
                      ? isHovered
                        ? 'border-emerald-400 bg-emerald-500/18'
                        : 'border-emerald-500/50 bg-emerald-500/10'
                      : isActive || isHovered
                        ? 'border-cyan-400 bg-cyan-500/12'
                        : 'border-slate-800 bg-[#121B2B] hover:border-slate-700'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`font-mono text-xs font-bold ${
                          isMatched ? 'text-emerald-300' : 'text-cyan-400'
                        }`}
                      >
                        {item.v2FieldCode}
                      </span>
                      <span className="text-xs font-medium text-slate-200">{item.v2Label}</span>
                      {item.cardinality && (isMatched || solved) && (
                        <span className="rounded bg-slate-800/90 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                          {item.cardinality}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
                      {item.v2SampleValue}
                    </p>
                  </div>

                  {isMatched ? (
                    <span className="flex shrink-0 items-center gap-1 font-mono text-[11px] font-semibold text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {matched[item.id].split('.')[1]}
                    </span>
                  ) : isActive ? (
                    <ArrowRight className="h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN: FHIR R4 JSON Resource + Live Cardinality/Terminology Inspector + Target Buttons */}
        <div className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-[#0F1623] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-100">
              FHIR R4 {mission.resourceType} JSON
            </h3>
            <span className="font-mono text-[11px] text-cyan-400">
              {mission.resourceType}.json
            </span>
          </div>

          {/* Live Highlight Metadata Strip (Path + Cardinality + Terminology System) */}
          {inspectedMapping && isInspectedRevealed ? (
            <div
              data-testid="fhir-inspector-strip"
              className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-cyan-500/35 bg-cyan-500/[0.08] px-3 py-2 text-[11px]"
            >
              <span className="font-mono font-semibold text-cyan-200">
                {inspectedMapping.v2FieldCode} → {inspectedMapping.correctFhirPath}
              </span>
              {inspectedMapping.cardinality && (
                <span className="rounded border border-amber-500/40 bg-amber-500/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-200">
                  Card: {inspectedMapping.cardinality}
                </span>
              )}
              {inspectedMapping.terminologySystem && (
                <span className="truncate font-mono text-[10px] text-emerald-300">
                  {inspectedMapping.terminologySystem}
                </span>
              )}
            </div>
          ) : (
            <div className="rounded-lg border border-slate-800/80 bg-[#0A0E16] px-3 py-2 text-[11px] text-slate-400">
              Map an HL7 field (then hover or click it) to spotlight its JSON block, cardinality, and terminology URI.
            </div>
          )}

          {/* Full Multi-Line Highlighted FHIR JSON Preview */}
          <div className="overflow-hidden rounded-lg border border-slate-800 bg-[#0A0E16]">
            <pre className="max-h-60 overflow-auto px-3 py-2.5 font-mono text-[11px] leading-relaxed text-slate-300">
              {jsonLines.map((line, i) => {
                const isActiveBlock = activeHighlightLines.has(i);
                const isMappedBlock = mappedLineSet.has(i);
                return (
                  <div
                    key={i}
                    className={`rounded px-1.5 transition-colors ${
                      isActiveBlock && !isMappedBlock
                        ? 'bg-cyan-500/20 text-cyan-100 ring-1 ring-inset ring-cyan-500/40'
                        : isActiveBlock && isMappedBlock
                          ? 'bg-emerald-500/25 text-emerald-100 ring-1 ring-inset ring-emerald-400/50'
                          : isMappedBlock
                            ? 'bg-emerald-500/12 text-emerald-200'
                            : ''
                    }`}
                  >
                    {line}
                  </div>
                );
              })}
            </pre>
          </div>

          {/* Target Mapping Buttons */}
          <div>
            <p className="mb-2 text-xs font-medium text-slate-400">
              Click the matching path for{' '}
              <span className="font-mono font-semibold text-cyan-300">
                {activeMapping?.v2FieldCode ?? 'each field'}
              </span>
              :
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {mission.targetOptions.map((opt) => {
                const isAlreadyMapped = matchedPaths.has(opt.path);
                const isHintMatch =
                  hintActive &&
                  !isAlreadyMapped &&
                  activeMapping?.correctFhirPath === opt.path;

                return (
                  <button
                    key={opt.path}
                    type="button"
                    disabled={isAlreadyMapped || solved}
                    onClick={() => handleSelectTarget(opt.path)}
                    className={`rounded-lg border px-3 py-2 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                      isAlreadyMapped
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200 opacity-85'
                        : isHintMatch
                          ? 'animate-hint-ring border-amber-400 bg-amber-500/15 text-amber-100'
                          : 'border-slate-700/80 bg-[#121B2B] text-slate-100 hover:border-cyan-400/70 hover:bg-[#162338]'
                    }`}
                  >
                    <p className="font-mono text-xs font-semibold">{opt.label}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400">{opt.description}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Inline Feedback Bar */}
      {inlineMsg && (
        <div
          role="status"
          className={`animate-fade-lift flex items-start gap-2.5 rounded-lg border px-4 py-3 text-xs ${
            inlineMsg.ok
              ? 'border-emerald-500/40 bg-emerald-500/[0.08] text-emerald-100'
              : 'border-amber-500/40 bg-amber-500/[0.08] text-amber-100'
          }`}
        >
          {inlineMsg.ok ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          ) : (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
          )}
          <span>{inlineMsg.text}</span>
        </div>
      )}
    </div>
  );
}
