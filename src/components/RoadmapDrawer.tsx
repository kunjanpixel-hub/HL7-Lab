import { Calendar, CheckCircle2, Circle, X } from 'lucide-react';
import { ROADMAP_SPRINTS } from '../data/roadmap';
import { getRoadmapStats } from '../utils/roadmap';

interface RoadmapDrawerProps {
  open: boolean;
  checkedIds: string[];
  onToggleItem: (itemId: string) => void;
  onClose: () => void;
}

export function RoadmapDrawer({
  open,
  checkedIds,
  onToggleItem,
  onClose,
}: RoadmapDrawerProps) {
  if (!open) return null;

  const stats = getRoadmapStats(checkedIds);
  const checkedSet = new Set(checkedIds);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="16-Week Certification Roadmap"
    >
      <div
        className="absolute inset-0 bg-slate-950/75"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="animate-slide-in-right relative z-10 flex h-full w-full max-w-lg flex-col border-l border-slate-800 bg-[#0D131F] shadow-2xl">
        {/* Header */}
        <div className="border-b border-slate-800 px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/35 bg-emerald-500/12 text-emerald-300">
                <Calendar className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-slate-100">
                  16-Week Cert Track Roadmap
                </h2>
                <p className="text-xs text-slate-400">
                  HL7 v2.8 Control + FHIR R4 + Job-Ready Launch
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close 16-week roadmap drawer"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Overall Progress Bar */}
          <div className="mt-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-cyan-300">
                {stats.allComplete
                  ? 'All 4 Sprints Complete!'
                  : `Current: Sprint ${stats.currentSprint.number} (${stats.currentSprint.weeks})`}
              </span>
              <span className="font-mono font-semibold text-slate-200 tabular-nums">
                {stats.overallPct}% ({stats.completedItems}/{stats.totalItems})
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-900">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-300"
                style={{ width: `${stats.overallPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* 4 Sprints List */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          {ROADMAP_SPRINTS.map((sprint) => {
            const sprintStat = stats.sprints.find((s) => s.number === sprint.number)!;
            const isCurrent =
              !stats.allComplete && stats.currentSprint.number === sprint.number;

            return (
              <section
                key={sprint.number}
                className={`rounded-xl border p-4 transition-colors ${
                  sprintStat.isComplete
                    ? 'border-emerald-500/40 bg-emerald-500/[0.05]'
                    : isCurrent
                      ? 'border-cyan-500/45 bg-[#10192A]'
                      : 'border-slate-800 bg-[#0A0E16]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-100">
                        {sprint.title}
                      </h3>
                      <span className="font-mono text-[11px] text-slate-400">
                        {sprint.weeks}
                      </span>
                      {isCurrent && (
                        <span className="rounded border border-cyan-500/45 bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-cyan-300">
                          CURRENT
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">{sprint.focus}</p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold text-emerald-300 tabular-nums">
                    {sprintStat.pct}%
                  </span>
                </div>

                <div className="mt-3 space-y-2">
                  {sprint.items.map((item) => {
                    const checked = checkedSet.has(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() => onToggleItem(item.id)}
                        className={`flex w-full items-start gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                          checked
                            ? 'border-emerald-500/35 bg-emerald-500/[0.08] text-emerald-100'
                            : 'border-slate-800/80 bg-[#0D131F] text-slate-200 hover:border-slate-700'
                        }`}
                      >
                        {checked ? (
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                            aria-hidden="true"
                          />
                        ) : (
                          <Circle
                            className="mt-0.5 h-4 w-4 shrink-0 text-slate-600"
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-xs leading-snug ${
                              checked ? 'line-through decoration-emerald-400/50 opacity-85' : ''
                            }`}
                          >
                            {item.label}
                          </p>
                          <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                            {item.meta}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        <div className="border-t border-slate-800 px-5 py-3 text-center text-[11px] text-slate-500">
          Checklist saves automatically in your browser · Zero account required
        </div>
      </aside>
    </div>
  );
}
