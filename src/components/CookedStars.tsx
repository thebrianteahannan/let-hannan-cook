"use client";

import type { CookedRater } from "@/lib/cooked-stars";

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-full w-full" aria-hidden="true">
      <path
        d="M12 3.2l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 15.6 7.2 18.1l.9-5.4L4.2 8.9l5.4-.8L12 3.2z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CookedStars({
  myStars,
  starsAvg,
  starsN,
  raters,
  onRate,
  compact,
}: {
  myStars: number;
  starsAvg: number;
  starsN: number;
  raters?: CookedRater[];
  onRate: (stars: number) => void;
  compact?: boolean;
}) {
  const names = (raters || [])
    .filter((row) => row.name)
    .map((row) => `${row.name} ${row.stars}`)
    .join(" · ");
  return (
    <div className={compact ? "mt-1" : "mt-2"}>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-label={`${n} star${n === 1 ? "" : "s"}`}
            aria-pressed={myStars === n}
            onClick={(e) => {
              e.stopPropagation();
              onRate(n);
            }}
            className={`text-gold ${compact ? "h-6 w-6" : "h-8 w-8"}`}
          >
            <StarIcon filled={n <= myStars} />
          </button>
        ))}
        <span className={`min-w-0 text-muted ${compact ? "text-[11px]" : "text-xs"}`}>
          {starsN
            ? `${starsAvg} · ${starsN} ${starsN === 1 ? "vote" : "votes"}`
            : compact
              ? "Rate it"
              : "Tap stars if you want this again"}
        </span>
      </div>
      {!compact && names ? <p className="mt-1 text-xs text-muted">{names}</p> : null}
    </div>
  );
}
