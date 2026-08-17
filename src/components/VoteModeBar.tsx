"use client";

import { VOTE_MODE_INFO, type VoteMode } from "@/lib/vote-mode-info";

export function VoteModeBar({
  mode,
  counts,
  onMode,
  className = "",
  blurbClassName = "",
}: {
  mode: VoteMode;
  counts?: { available: number; cooking: number; cooked: number };
  onMode: (mode: VoteMode) => void;
  className?: string;
  blurbClassName?: string;
}) {
  const current = VOTE_MODE_INFO.find((row) => row.id === mode) || VOTE_MODE_INFO[0];
  return (
    <div className={`mb-2 ${className}`}>
      <div className="chip-row flex gap-1 overflow-x-auto pb-1 md:pb-0">
        {VOTE_MODE_INFO.map((row) => {
          const n = row.id === "all" ? null : counts?.[row.id];
          return (
            <button
              key={row.id}
              type="button"
              onClick={() => onMode(row.id)}
              className={`h-8 shrink-0 rounded-full px-3 text-xs font-semibold ${
                mode === row.id ? "bg-terracotta text-white" : "bg-card text-muted"
              }`}
            >
              {row.label}
              {n != null ? <span className="ml-1 tabular-nums opacity-80">{n}</span> : null}
            </button>
          );
        })}
      </div>
      <p className={`text-xs text-muted ${blurbClassName}`}>{current.blurb}</p>
    </div>
  );
}
