import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Layers,
  ServerCrash,
  Terminal,
  XCircle,
} from 'lucide-react';
import type { EngineLogModel } from '../utils/engineLog';

export type PayloadViewMode = 'xray' | 'engine-log';

interface PayloadViewToggleProps {
  mode: PayloadViewMode;
  onChange: (mode: PayloadViewMode) => void;
  engineStatus: EngineLogModel['status'];
  errorCount: number;
}

export function PayloadViewToggle({
  mode,
  onChange,
  engineStatus,
  errorCount,
}: PayloadViewToggleProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div
        role="tablist"
        aria-label="Payload view mode"
        className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0A0E16] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'xray'}
          onClick={() => onChange('xray')}
          className={`flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
            mode === 'xray'
              ? 'bg-cyan-500/15 text-cyan-200 ring-1 ring-cyan-500/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          LiveLab X-Ray
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === 'engine-log'}
          onClick={() => onChange('engine-log')}
          className={`flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
            mode === 'engine-log'
              ? 'bg-slate-800/90 text-slate-100 ring-1 ring-slate-600/70'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Real-World Engine Log</span>
          <span
            aria-hidden="true"
            className={`ml-0.5 h-2 w-2 rounded-full ${
              engineStatus === 'SENT'
                ? 'bg-emerald-400'
                : engineStatus === 'ERROR'
                  ? 'bg-rose-400'
                  : 'bg-amber-400'
            }`}
          />
          {engineStatus === 'ERROR' && errorCount > 0 && (
            <span className="font-mono text-[10px] font-bold text-rose-300 tabular-nums">
              {errorCount}
            </span>
          )}
        </button>
      </div>

      <span className="font-mono text-[11px] text-slate-500">
        {mode === 'engine-log'
          ? 'Mirth Connect · MLLP · ServiceNow Preview'
          : 'Interactive Segment & Delimiter Inspector'}
      </span>
    </div>
  );
}

interface RealWorldEngineLogProps {
  model: EngineLogModel;
}

export function RealWorldEngineLog({ model }: RealWorldEngineLogProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyAck = async () => {
    try {
      await navigator.clipboard.writeText(model.mllpResponse.rawBlock);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = model.mllpResponse.rawBlock;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const statusClasses =
    model.status === 'SENT'
      ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
      : model.status === 'ERROR'
        ? 'border-rose-500/45 bg-rose-500/15 text-rose-300'
        : 'border-amber-500/45 bg-amber-500/15 text-amber-300';

  const ackColorClass =
    model.ackCode === 'AA' && model.status === 'SENT'
      ? 'text-emerald-300'
      : model.ackCode === 'AR'
        ? 'text-rose-300'
        : 'text-amber-300';

  return (
    <div
      role="region"
      aria-label="Real-World Engine Log"
      className="animate-fade-lift space-y-3.5"
    >
      {/* 1. Interface Engine Queue Row (Mirth Connect Style) */}
      <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#070B12]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-[#0D131F] px-4 py-2.5">
          <div className="flex items-center gap-2 font-mono text-xs font-medium text-slate-200">
            <Activity className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
            <span>Mirth Connect · Message Queue</span>
          </div>
          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
            {model.sourceSystem} → {model.destinationSystem}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left font-mono text-xs">
            <thead>
              <tr className="border-b border-slate-800/70 bg-[#0A0F18] text-[10px] uppercase tracking-wider text-slate-500">
                <th scope="col" className="px-4 py-2 font-semibold">
                  Status
                </th>
                <th scope="col" className="px-3 py-2 font-semibold">
                  Timestamp
                </th>
                <th scope="col" className="px-3 py-2 font-semibold">
                  Channel Name
                </th>
                <th scope="col" className="px-3 py-2 font-semibold">
                  Connector
                </th>
                <th scope="col" className="px-3 py-2 font-semibold">
                  Control ID (MSH-10)
                </th>
                <th scope="col" className="px-4 py-2 text-right font-semibold">
                  Errors
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="transition-colors hover:bg-slate-900/50">
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-bold tracking-wide ${statusClasses}`}
                  >
                    {model.status === 'SENT' ? (
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    ) : model.status === 'ERROR' ? (
                      <XCircle className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                    )}
                    {model.status}
                  </span>
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-slate-300 tabular-nums">
                  {model.timestamp}
                </td>
                <td className="whitespace-nowrap px-3 py-3 font-semibold text-cyan-300">
                  {model.channelName}
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-slate-300">
                  {model.connectorName}{' '}
                  <span className="text-slate-500">({model.portLabel})</span>
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-slate-100">
                  {model.controlId}
                </td>
                <td
                  className={`whitespace-nowrap px-4 py-3 text-right font-bold tabular-nums ${
                    model.errorCount > 0 ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {model.errorCount}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. Raw MLLP ACK/NAK Response over TCP/IP */}
      <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#070B12]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-[#0D131F] px-4 py-2.5">
          <div className="flex items-center gap-2 font-mono text-xs font-medium text-slate-200">
            <Terminal className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>Raw MLLP ACK/NAK Response</span>
            <span className="text-[10px] text-slate-500">0x0B … 0x1C 0x0D</span>
          </div>
          <button
            type="button"
            onClick={handleCopyAck}
            className="flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-slate-900/70 px-2.5 py-1 font-mono text-[11px] text-slate-300 transition-colors hover:border-cyan-500/50 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" aria-hidden="true" />
                Copy ACK
              </>
            )}
          </button>
        </div>

        <pre className="overflow-x-auto px-4 py-3.5 font-mono text-xs leading-6 text-slate-300">
          <div>
            <span className="mr-1 text-slate-500">&lt;VT&gt;</span>
            <span className="font-bold text-cyan-400">MSH</span>
            <span>{model.mllpResponse.mshLine.slice(3)}</span>
          </div>
          <div>
            <span className={`font-bold ${ackColorClass}`}>MSA</span>
            <span className="text-slate-500">|</span>
            <span className={`font-bold ${ackColorClass}`}>
              {model.status === 'QUEUED' ? 'PENDING' : model.ackCode}
            </span>
            <span className="text-slate-500">|</span>
            <span className="text-slate-100">{model.controlId}</span>
            <span className="text-slate-500">|</span>
            <span className="text-slate-300">
              {model.mllpResponse.msaLine.split('|').slice(3).join('|')}
            </span>
          </div>
          {model.mllpResponse.errLine && (
            <div className="mt-0.5 rounded bg-rose-500/[0.08] px-1.5 -mx-1.5 text-rose-200">
              <span className="font-bold text-rose-400">ERR</span>
              <span>{model.mllpResponse.errLine.slice(3)}</span>
            </div>
          )}
          <div className="text-slate-500">&lt;FS&gt;&lt;CR&gt;</div>
        </pre>
      </div>

      {/* 3. Hospital Alert Ticket Card (ServiceNow / Teams Preview) */}
      <div
        className={`rounded-xl border p-4 transition-colors ${
          model.alertTicket.state === 'AUTO-RESOLVED'
            ? 'border-emerald-500/40 bg-emerald-500/[0.06]'
            : model.alertTicket.state === 'OPEN'
              ? model.alertTicket.priority === 'Priority 1'
                ? 'border-rose-500/40 bg-rose-500/[0.06]'
                : 'border-amber-500/40 bg-amber-500/[0.06]'
              : 'border-slate-800 bg-[#0D131F]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            {model.alertTicket.state === 'AUTO-RESOLVED' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            ) : (
              <ServerCrash
                className={`h-4 w-4 ${
                  model.alertTicket.state === 'OPEN'
                    ? model.alertTicket.priority === 'Priority 1'
                      ? 'text-rose-400'
                      : 'text-amber-400'
                    : 'text-slate-400'
                }`}
                aria-hidden="true"
              />
            )}
            <span className="font-mono font-semibold text-slate-200">
              {model.alertTicket.ticketId}
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-400">{model.alertTicket.source}</span>
          </div>

          <span
            className={`rounded border px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider ${
              model.alertTicket.state === 'AUTO-RESOLVED'
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                : model.alertTicket.state === 'OPEN'
                  ? model.alertTicket.priority === 'Priority 1'
                    ? 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                    : 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                  : 'border-slate-700 bg-slate-800/80 text-slate-300'
            }`}
          >
            {model.alertTicket.state}
          </span>
        </div>

        <p className="mt-2.5 text-sm font-semibold text-slate-100">
          {model.alertTicket.headline}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-slate-300">
          {model.alertTicket.detail}
        </p>
        {model.alertTicket.resolutionNote && (
          <p className="mt-2 font-mono text-[11px] font-medium text-emerald-300">
            {model.alertTicket.resolutionNote}
          </p>
        )}
      </div>
    </div>
  );
}
