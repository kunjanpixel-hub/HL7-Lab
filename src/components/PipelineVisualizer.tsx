import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Database,
  FileInput,
  FlaskConical,
  XCircle,
} from 'lucide-react';
import type { PipelineNodeDef, PipelineStatus } from '../types/hl7';

interface PipelineVisualizerProps {
  nodes: PipelineNodeDef[];
  status: PipelineStatus;
  failureNodeIndex?: number;
  statusMessage?: string;
  packetLabel?: string;
  compact?: boolean;
  spotlight?: boolean;
}

const DEFAULT_NODES: PipelineNodeDef[] = [
  { id: 'reg', label: 'Registration ADT', sublabel: 'EPIC_ADT', role: 'source' },
  { id: 'engine', label: 'Interface Engine', sublabel: 'Mirth Connect', role: 'engine' },
  { id: 'ehr', label: 'EHR Core', sublabel: 'MPI / Chart', role: 'ehr' },
  { id: 'lab', label: 'Lab / RIS', sublabel: 'SUNQUEST_LIS', role: 'downstream' },
];

function getNodeIcon(role: PipelineNodeDef['role']) {
  if (role === 'source') return FileInput;
  if (role === 'engine') return Cpu;
  if (role === 'ehr') return Database;
  return FlaskConical;
}

export function PipelineVisualizer({
  nodes = DEFAULT_NODES,
  status,
  failureNodeIndex = 3,
  statusMessage,
  packetLabel = 'HL7',
  compact = false,
  spotlight = false,
}: PipelineVisualizerProps) {
  const [packetPos, setPacketPos] = useState(14);
  const [packetDir, setPacketDir] = useState<'forward' | 'bounce'>('forward');

  useEffect(() => {
    if (status === 'idle') {
      setPacketDir('forward');
      setPacketPos(50);
      return;
    }

    if (status === 'flowing') {
      setPacketDir('forward');
      setPacketPos(14);
      const t = window.setTimeout(() => setPacketPos(86), 50);
      return () => window.clearTimeout(t);
    }

    if (status === 'ack') {
      setPacketDir('forward');
      setPacketPos(14);
      const t = window.setTimeout(() => setPacketPos(86), 40);
      return () => window.clearTimeout(t);
    }

    if (status === 'nak-ae' || status === 'nak-ar') {
      const targetPct = failureNodeIndex === 1 ? 38 : failureNodeIndex === 2 ? 62 : 84;
      setPacketDir('forward');
      setPacketPos(14);
      const t1 = window.setTimeout(() => setPacketPos(targetPct), 40);
      const t2 = window.setTimeout(() => {
        setPacketDir('bounce');
        setPacketPos(24);
      }, 480);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }
  }, [status, failureNodeIndex]);

  const isError = status === 'nak-ae' || status === 'nak-ar';
  const isAck = status === 'ack';

  const trackColor = isAck
    ? 'bg-emerald-500/75'
    : isError
      ? status === 'nak-ar'
        ? 'bg-rose-500/70'
        : 'bg-amber-500/70'
      : 'bg-cyan-500/45';

  const packetColorClass = isAck
    ? 'bg-emerald-400 text-slate-950 shadow-[0_0_20px_rgba(52,211,153,0.85)]'
    : isError
      ? status === 'nak-ar'
        ? 'bg-rose-400 text-slate-950 shadow-[0_0_20px_rgba(251,113,133,0.9)]'
        : 'bg-amber-400 text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.9)]'
      : 'bg-cyan-400 text-slate-950 shadow-[0_0_18px_rgba(34,211,238,0.85)]';

  const defaultStatusLabel = isAck
    ? 'ACK (AA) · Message accepted across pipeline'
    : status === 'nak-ae'
      ? 'NAK (AE) · Application error bounced back to sender'
      : status === 'nak-ar'
        ? 'NAK (AR) · Structural reject bounced back to sender'
        : status === 'flowing'
          ? 'Routing HL7 payload through Mirth Connect...'
          : 'Live hospital feed topology';

  const badgeText =
    packetDir === 'bounce' && isError
      ? status === 'nak-ar'
        ? 'NAK · AR'
        : 'NAK · AE'
      : isAck
        ? 'ACK · AA'
        : packetLabel.split('^')[0];

  return (
    <section
      aria-label="Hospital Data Pipeline Visualizer"
      data-pipeline-status={status}
      data-spotlight={spotlight ? 'true' : 'false'}
      className={`relative overflow-hidden rounded-xl border bg-[#0F1623]/90 backdrop-blur-sm transition-colors duration-300 ${
        spotlight
          ? 'animate-pipeline-spotlight border-emerald-400/80'
          : isAck
            ? 'border-emerald-500/40'
            : status === 'nak-ar'
              ? 'border-rose-500/45'
              : status === 'nak-ae'
                ? 'border-amber-500/45'
                : 'border-slate-800/90'
      } ${compact ? 'px-4 py-3.5 sm:px-5' : 'px-4 py-5 sm:px-7 sm:py-6'}`}
    >
      {/* Top status strip */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
          {isAck ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          ) : status === 'nak-ar' ? (
            <XCircle className="h-4 w-4 text-rose-400" aria-hidden="true" />
          ) : status === 'nak-ae' ? (
            <AlertTriangle className="h-4 w-4 text-amber-400" aria-hidden="true" />
          ) : (
            <ArrowRight className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
          )}
          <span
            className={
              isAck
                ? 'text-emerald-300'
                : status === 'nak-ar'
                  ? 'text-rose-300'
                  : status === 'nak-ae'
                    ? 'text-amber-300'
                    : 'text-slate-300'
            }
          >
            {statusMessage ?? defaultStatusLabel}
          </span>
        </div>

        <span className="font-mono text-[11px] text-slate-400 whitespace-nowrap">
          {isAck
            ? 'MSA-1: AA'
            : status === 'nak-ae'
              ? 'MSA-1: AE'
              : status === 'nak-ar'
                ? 'MSA-1: AR'
                : `PAYLOAD: ${packetLabel}`}
        </span>
      </div>

      {/* Node rail */}
      <div className="relative pt-2">
        {/* Horizontal connecting line behind nodes */}
        <div
          className="pointer-events-none absolute left-[12%] right-[12%] top-[31px] hidden h-[2px] bg-slate-800 sm:block"
          aria-hidden="true"
        >
          <div className={`h-full w-full transition-colors duration-300 ${trackColor}`} />
        </div>

        {/* Traveling glowing packet floating clearly above the rail (z-20) */}
        <div
          className="pointer-events-none absolute left-[12%] right-[12%] top-[10px] z-20 hidden h-[16px] sm:block"
          aria-hidden="true"
        >
          {status === 'idle' ? (
            <div
              className={`animate-packet-idle absolute left-1/2 top-1/2 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-tight whitespace-nowrap ${packetColorClass}`}
            >
              {badgeText}
            </div>
          ) : (
            <div
              className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-tight whitespace-nowrap transition-[left] duration-500 ease-out ${packetColorClass}`}
              style={{ left: `${packetPos}%` }}
            >
              {badgeText}
            </div>
          )}
        </div>

        {/* Nodes grid */}
        <div className="relative z-10 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {nodes.map((node, idx) => {
            const Icon = getNodeIcon(node.role);
            const isFailedNode = isError && idx === failureNodeIndex;
            const isPassedNode = isAck;
            return (
              <div
                key={node.id}
                className={`flex flex-col items-start sm:items-center sm:text-center ${
                  isFailedNode ? 'animate-node-shake' : ''
                }`}
              >
                <div className="relative">
                  {isPassedNode && (
                    <span
                      className="animate-ring-burst pointer-events-none absolute inset-0 rounded-xl border border-emerald-400"
                      aria-hidden="true"
                    />
                  )}
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl border transition-colors duration-300 ${
                      isFailedNode
                        ? status === 'nak-ar'
                          ? 'border-rose-400/80 bg-rose-500/15 text-rose-300'
                          : 'border-amber-400/80 bg-amber-500/15 text-amber-300'
                        : isPassedNode
                          ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-300'
                          : node.role === 'engine'
                            ? 'border-cyan-500/45 bg-[#121D2E] text-cyan-300'
                            : 'border-slate-700/80 bg-[#121B2B] text-slate-300'
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                </div>

                <div className="mt-2.5 min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-100 sm:text-sm">
                    {node.label}
                  </p>
                  <p className="truncate font-mono text-[11px] text-slate-400">
                    {node.sublabel}
                  </p>
                  {isFailedNode && (
                    <p
                      className={`mt-0.5 font-mono text-[11px] font-semibold ${
                        status === 'nak-ar' ? 'text-rose-400' : 'text-amber-400'
                      }`}
                    >
                      {status === 'nak-ar' ? 'Rejected (AR)' : 'Error (AE)'}
                    </p>
                  )}
                  {isPassedNode && idx === nodes.length - 1 && (
                    <p className="mt-0.5 font-mono text-[11px] font-semibold text-emerald-400">
                      ACK AA
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
