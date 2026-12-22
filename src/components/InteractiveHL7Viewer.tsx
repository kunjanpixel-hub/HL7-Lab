import { useState } from 'react';
import { HelpCircle, Info, X } from 'lucide-react';
import { DELIMITER_SPECS, FIELD_SPECS, SEGMENT_SPECS } from '../data/hl7Dictionary';
import type { DelimiterChar, ParsedField, ParsedSegment } from '../types/hl7';
import { parseHL7Message } from '../utils/hl7Parser';

type InspectedTarget =
  | { kind: 'segment'; segId: string }
  | { kind: 'field'; code: string; value: string }
  | { kind: 'delimiter'; char: DelimiterChar }
  | null;

interface InteractiveHL7ViewerProps {
  message: string;
  brokenFieldCode?: string;
  relatedFieldCodes?: string[];
  hintActive?: boolean;
  resolvedFieldCode?: string;
  onFieldClick?: (fieldCode: string) => void;
  title?: string;
}

const SEGMENT_TEXT_COLORS: Record<string, string> = {
  MSH: 'text-cyan-400',
  EVN: 'text-sky-400',
  PID: 'text-emerald-400',
  PV1: 'text-amber-400',
  ORC: 'text-indigo-400',
  OBR: 'text-amber-300',
  OBX: 'text-rose-400',
  MSA: 'text-emerald-300',
};

export function InteractiveHL7Viewer({
  message,
  brokenFieldCode,
  relatedFieldCodes = [],
  hintActive = false,
  resolvedFieldCode,
  onFieldClick,
  title = 'Live HL7 v2 Payload',
}: InteractiveHL7ViewerProps) {
  const segments = parseHL7Message(message);
  const [inspected, setInspected] = useState<InspectedTarget>(null);
  const [pinned, setPinned] = useState<boolean>(false);

  const handleInspect = (target: InspectedTarget, pin = false) => {
    if (pin) {
      setInspected(target);
      setPinned(true);
      if (target?.kind === 'delimiter') {
        onFieldClick?.(`delim:${target.char}`);
      } else if (target?.kind === 'segment') {
        onFieldClick?.(target.segId);
      }
      return;
    }
    if (!pinned) {
      setInspected(target);
    }
  };

  const clearInspection = () => {
    setPinned(false);
    setInspected(null);
  };

  /**
   * Renders field contents as sibling buttons (never nested <button> inside <button>!).
   */
  const renderFieldGroup = (field: ParsedField) => {
    const isBroken = brokenFieldCode === field.code && resolvedFieldCode !== field.code;
    const isResolved = resolvedFieldCode === field.code;
    const isRelated = relatedFieldCodes.includes(field.code);
    const isSelected = inspected?.kind === 'field' && inspected.code === field.code;

    const groupClasses = `inline-flex flex-wrap items-center rounded px-1 py-0.5 font-mono text-xs transition-all sm:text-[13px] ${
      isResolved
        ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/70'
        : isBroken && hintActive
          ? 'animate-hint-ring bg-amber-500/20 text-amber-200 ring-1 ring-amber-400'
          : isBroken
            ? 'bg-rose-500/12 text-rose-200 ring-1 ring-rose-500/45 hover:bg-rose-500/20'
            : isSelected
              ? 'bg-cyan-500/20 text-cyan-100 ring-1 ring-cyan-400/60'
              : isRelated && hintActive
                ? 'bg-amber-500/10 text-amber-200/90 ring-1 ring-amber-500/30'
                : 'text-slate-200 hover:bg-slate-800/80'
    }`;

    // Encoding characters (MSH-2): each character is its own delimiter button
    if (field.isEncodingChars) {
      return (
        <span data-field-code={field.code} className={groupClasses}>
          {field.raw.split('').map((ch, idx) => {
            const d = ch as DelimiterChar;
            return (
              <button
                key={`${field.code}-${idx}`}
                type="button"
                onMouseEnter={() => handleInspect({ kind: 'delimiter', char: d })}
                onClick={() => handleInspect({ kind: 'delimiter', char: d }, true)}
                className="rounded px-0.5 text-amber-300 hover:bg-amber-500/20 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400"
                aria-label={`Inspect MSH-2 delimiter ${ch}`}
              >
                {ch}
              </button>
            );
          })}
        </span>
      );
    }

    // Empty field
    if (field.raw.length === 0) {
      return (
        <span data-field-code={field.code} className={groupClasses}>
          <button
            type="button"
            onMouseEnter={() =>
              handleInspect({ kind: 'field', code: field.code, value: '' })
            }
            onClick={() => {
              handleInspect({ kind: 'field', code: field.code, value: '' }, true);
              onFieldClick?.(field.code);
            }}
            className="italic text-slate-500 hover:text-slate-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400"
            aria-label={`Inspect empty field ${field.code}`}
          >
            empty
          </button>
        </span>
      );
    }

    // Simple single-component field
    if (field.components.length === 1) {
      return (
        <span data-field-code={field.code} className={groupClasses}>
          <button
            type="button"
            onMouseEnter={() =>
              handleInspect({ kind: 'field', code: field.code, value: field.raw })
            }
            onClick={() => {
              handleInspect({ kind: 'field', code: field.code, value: field.raw }, true);
              onFieldClick?.(field.code);
            }}
            className="text-left hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400"
            aria-label={`Inspect field ${field.code}: ${field.raw}`}
          >
            {field.raw}
          </button>
        </span>
      );
    }

    // Multi-component field separated by ^ (sibling buttons only, valid HTML!)
    return (
      <span data-field-code={field.code} className={groupClasses}>
        {field.components.map((comp, idx) => (
          <span key={`${field.code}-c${idx}`} className="inline-flex items-center">
            {idx > 0 && (
              <button
                type="button"
                onMouseEnter={() => handleInspect({ kind: 'delimiter', char: '^' })}
                onClick={() => handleInspect({ kind: 'delimiter', char: '^' }, true)}
                className="mx-[1px] rounded px-0.5 font-bold text-amber-400/90 hover:bg-amber-500/20 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400"
                aria-label={`Inspect caret separator inside ${field.code}`}
              >
                ^
              </button>
            )}
            {comp.length > 0 && (
              <button
                type="button"
                onMouseEnter={() =>
                  handleInspect({ kind: 'field', code: field.code, value: field.raw })
                }
                onClick={() => {
                  handleInspect({ kind: 'field', code: field.code, value: field.raw }, true);
                  onFieldClick?.(field.code);
                }}
                className="text-left hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400"
                aria-label={`Inspect field ${field.code} component ${comp}`}
              >
                {comp}
              </button>
            )}
          </span>
        ))}
      </span>
    );
  };

  const renderSegmentLine = (seg: ParsedSegment) => {
    const segColor = SEGMENT_TEXT_COLORS[seg.id] ?? 'text-cyan-400';

    return (
      <div
        key={`${seg.id}-${seg.lineIndex}`}
        className="flex flex-wrap items-baseline gap-y-1 border-b border-slate-800/60 py-2.5 last:border-b-0"
      >
        {/* Segment ID button */}
        <button
          type="button"
          onMouseEnter={() => handleInspect({ kind: 'segment', segId: seg.id })}
          onClick={() => handleInspect({ kind: 'segment', segId: seg.id }, true)}
          className={`mr-1 shrink-0 rounded px-1.5 py-0.5 font-mono text-xs font-bold transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400 sm:text-[13px] ${segColor}`}
          aria-label={`Inspect ${seg.id} segment`}
        >
          {seg.id}
        </button>

        {/* Fields */}
        {seg.fields.map((field) => {
          if (seg.id === 'MSH' && field.index === 1) {
            return (
              <button
                key={field.code}
                type="button"
                onMouseEnter={() => handleInspect({ kind: 'delimiter', char: '|' })}
                onClick={() => handleInspect({ kind: 'delimiter', char: '|' }, true)}
                className="rounded px-0.5 font-mono text-[13px] font-bold text-cyan-500/80 hover:bg-cyan-500/20 hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400"
                aria-label="Inspect MSH-1 pipe field separator"
              >
                |
              </button>
            );
          }

          return (
            <span key={field.code} className="inline-flex items-baseline">
              {!(seg.id === 'MSH' && field.index === 2) && (
                <button
                  type="button"
                  onMouseEnter={() => handleInspect({ kind: 'delimiter', char: '|' })}
                  onClick={() => handleInspect({ kind: 'delimiter', char: '|' }, true)}
                  className="mx-[1px] rounded px-0.5 font-mono text-[13px] text-slate-600 transition-colors hover:bg-cyan-500/20 hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400"
                  aria-label="Inspect pipe field separator"
                >
                  |
                </button>
              )}

              {renderFieldGroup(field)}
            </span>
          );
        })}
      </div>
    );
  };

  const renderInspector = () => {
    if (!inspected) {
      return (
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Info className="h-3.5 w-3.5 shrink-0 text-cyan-400" aria-hidden="true" />
          <span>
            Hover or click any <span className="font-mono text-slate-200">segment</span>,{' '}
            <span className="font-mono text-cyan-400">|</span> pipe,{' '}
            <span className="font-mono text-amber-400">^</span> caret, or field value to inspect it inline.
          </span>
        </div>
      );
    }

    if (inspected.kind === 'delimiter') {
      const spec = DELIMITER_SPECS[inspected.char];
      return (
        <div className="animate-fade-lift flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-xs font-bold text-amber-300">
                {spec.char}
              </span>
              <span className="text-xs font-semibold text-slate-100">{spec.name}</span>
              <span className="text-xs text-slate-500">·</span>
              <span className="font-mono text-[11px] text-slate-400">{spec.position}</span>
            </div>
            {pinned && (
              <button
                type="button"
                onClick={clearInspection}
                className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                aria-label="Close inline field inspector"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <p className="text-xs leading-relaxed text-slate-300">{spec.role}</p>
          <p className="font-mono text-[11px] text-cyan-300/90">Example: {spec.example}</p>
        </div>
      );
    }

    if (inspected.kind === 'segment') {
      const spec = SEGMENT_SPECS[inspected.segId];
      if (!spec) return null;
      return (
        <div className="animate-fade-lift flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className={`font-mono text-xs font-bold ${SEGMENT_TEXT_COLORS[spec.id] ?? 'text-cyan-400'}`}>
                {spec.id}
              </span>
              <span className="text-xs font-semibold text-slate-100">{spec.name}</span>
            </div>
            {pinned && (
              <button
                type="button"
                onClick={clearInspection}
                className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                aria-label="Close inline segment inspector"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <p className="text-xs leading-relaxed text-slate-300">{spec.summary}</p>
          <p className="text-xs text-slate-400">
            <span className="font-semibold text-cyan-300">HIM Bridge:</span> {spec.himContext}
          </p>
        </div>
      );
    }

    const spec = FIELD_SPECS[inspected.code];
    const [segId] = inspected.code.split('-');
    let liveFieldValue = inspected.value;
    for (const seg of segments) {
      const match = seg.fields.find((f) => f.code === inspected.code);
      if (match) {
        liveFieldValue = match.raw;
        break;
      }
    }
    return (
      <div className="animate-fade-lift flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`font-mono text-xs font-bold ${SEGMENT_TEXT_COLORS[segId] ?? 'text-cyan-400'}`}>
              {inspected.code}
            </span>
            <span className="text-xs font-semibold text-slate-100">
              {spec ? spec.name : 'HL7 Field'}
            </span>
            {spec?.dataType && (
              <>
                <span className="text-slate-600">·</span>
                <span className="font-mono text-[11px] text-slate-400">Type {spec.dataType}</span>
              </>
            )}
            <span className="text-slate-600">·</span>
            <span className="font-mono text-[11px] text-slate-300">
              Current: {liveFieldValue ? `"${liveFieldValue}"` : '(empty)'}
            </span>
          </div>
          {pinned && (
            <button
              type="button"
              onClick={clearInspection}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              aria-label="Close inline field inspector"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        {spec ? (
          <>
            <p className="text-xs leading-relaxed text-slate-300">{spec.shortDesc}</p>
            <p className="text-xs text-slate-400">
              <span className="font-semibold text-cyan-300">HIM → Analyst:</span> {spec.himTip}
            </p>
          </>
        ) : (
          <p className="flex items-center gap-1.5 text-xs text-slate-400">
            <HelpCircle className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            Positional field inside the {segId} segment. Empty fields keep downstream positions aligned.
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0A0E16]">
      <div className="flex items-center justify-between border-b border-slate-800/80 bg-[#0E1420] px-4 py-2.5">
        <span className="font-mono text-xs font-medium text-slate-300">{title}</span>
        <span className="text-[11px] text-slate-500">Click any token to pin X-Ray spec</span>
      </div>

      <div className="overflow-x-auto px-4 py-2" role="region" aria-label="Interactive HL7 message">
        {segments.map(renderSegmentLine)}
      </div>

      <div
        className="min-h-[68px] border-t border-slate-800/80 bg-[#0D131F] px-4 py-3"
        aria-live="polite"
      >
        {renderInspector()}
      </div>
    </div>
  );
}
