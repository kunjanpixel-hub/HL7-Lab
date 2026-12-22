import { useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
  Cpu,
  Layers,
  MessageSquareText,
} from 'lucide-react';
import type { Mission } from '../types/hl7';
import { getMissionDeepDive } from '../data/deepDiveData';

type DeepDiveTab = 'fields' | 'engine' | 'interview';

interface AnalystDeepDiveProps {
  mission: Mission;
  isBookmarked: boolean;
  onToggleBookmark: (missionId: string) => void;
  onTick?: () => void;
}

export function AnalystDeepDive({
  mission,
  isBookmarked,
  onToggleBookmark,
  onTick,
}: AnalystDeepDiveProps) {
  const [expanded, setExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<DeepDiveTab>('fields');
  const [showAnswer, setShowAnswer] = useState(false);

  const deepDive = getMissionDeepDive(mission);

  const tabs: Array<{ id: DeepDiveTab; label: string; icon: typeof Layers }> = [
    { id: 'fields', label: 'Field & Data Type', icon: Layers },
    { id: 'engine', label: 'Interface Engine Rule', icon: Cpu },
    { id: 'interview', label: 'Interview Prep Q&A', icon: MessageSquareText },
  ];

  return (
    <div className="rounded-xl border border-slate-800/90 bg-[#0B101A]/90">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => {
            onTick?.();
            setExpanded((prev) => !prev);
          }}
          className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs font-semibold text-slate-200 transition-colors hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          {expanded ? (
            <ChevronUp className="h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
          )}
          <span>Analyst Deep Dive</span>
          <span className="hidden text-[11px] font-normal text-slate-400 sm:inline">
            Data types · Engine rule · Interview Q&amp;A
          </span>
        </button>

        <button
          type="button"
          aria-pressed={isBookmarked}
          aria-label={isBookmarked ? 'Remove bookmark from Review Later' : 'Bookmark for Review Later'}
          onClick={() => {
            onTick?.();
            onToggleBookmark(mission.id);
          }}
          className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
            isBookmarked
              ? 'border-amber-500/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/20'
              : 'border-slate-700/80 bg-slate-900/70 text-slate-300 hover:border-amber-500/40 hover:text-amber-200'
          }`}
        >
          {isBookmarked ? (
            <BookmarkCheck className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
          ) : (
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{isBookmarked ? 'Saved' : 'Review Later'}</span>
        </button>
      </div>

      {expanded && (
        <div className="space-y-3 border-t border-slate-800/80 px-4 pb-4 pt-3">
          {/* 3 Mini Tabs */}
          <div
            role="tablist"
            aria-label="Analyst Deep Dive sections"
            className="flex flex-wrap gap-1 rounded-lg border border-slate-800 bg-[#0E1420] p-0.5"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    onTick?.();
                    setActiveTab(tab.id);
                  }}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                    isSelected
                      ? 'bg-slate-800 text-cyan-200'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab 1: Field & Data Type Breakdown */}
          {activeTab === 'fields' && (
            <div className="space-y-3">
              <div>
                <p className="font-mono text-[11px] font-semibold text-cyan-300">
                  {deepDive.dataTypeName}
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  {deepDive.components.map((comp) => (
                    <div
                      key={`${comp.slot}-${comp.label}`}
                      className="rounded-lg border border-slate-800/80 bg-[#0F1623] px-3 py-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-amber-300">
                          {comp.slot}
                        </span>
                        <span className="text-[10px] text-slate-400">{comp.label}</span>
                      </div>
                      <p className="mt-1 truncate font-mono text-[11px] text-slate-200">
                        {comp.example}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="overflow-hidden rounded-lg border border-slate-800/80 bg-[#0F1623]">
                <div className="border-b border-slate-800/80 bg-[#121A28] px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {deepDive.tableRef}
                </div>
                <div className="divide-y divide-slate-800/60">
                  {deepDive.tableCodes.map((row) => (
                    <div
                      key={row.code}
                      className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-3 py-1.5 text-xs"
                    >
                      <span className="min-w-[4.5rem] font-mono font-bold text-emerald-300">
                        {row.code}
                      </span>
                      <span className="text-slate-300">{row.meaning}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Interface Engine Rule */}
          {activeTab === 'engine' && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-violet-300">
                  {deepDive.engineRule.layer}
                </span>
                <span className="text-slate-600">·</span>
                <span className="font-semibold text-slate-100">
                  {deepDive.engineRule.title}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                {deepDive.engineRule.summary}
              </p>
              <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-[#080C14] px-3.5 py-3 font-mono text-[11px] leading-relaxed text-cyan-200">
                {deepDive.engineRule.snippet}
              </pre>
            </div>
          )}

          {/* Tab 3: Interview Prep Q&A */}
          {activeTab === 'interview' && (
            <div className="space-y-3 rounded-lg border border-slate-800/80 bg-[#0F1623] p-3.5">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                  Interview Question
                </p>
                <p className="mt-1 text-xs font-medium leading-relaxed text-slate-100 sm:text-[13px]">
                  {deepDive.interviewQa.question}
                </p>
              </div>

              <div className="border-t border-slate-800/80 pt-2.5">
                <button
                  type="button"
                  aria-expanded={showAnswer}
                  onClick={() => {
                    onTick?.();
                    setShowAnswer((prev) => !prev);
                  }}
                  className="flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-semibold text-emerald-200 transition-colors hover:bg-emerald-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  {showAnswer ? (
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{showAnswer ? 'Hide Strong Answer' : 'Show Strong Answer'}</span>
                </button>

                {showAnswer && (
                  <p className="animate-fade-lift mt-2.5 text-xs leading-relaxed text-slate-200">
                    {deepDive.interviewQa.strongAnswer}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
