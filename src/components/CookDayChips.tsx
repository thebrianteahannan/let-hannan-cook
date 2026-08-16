"use client";

import { thisWeekDays, weekdayLabel } from "@/lib/cook-week";

export function CookDayChips({
  cookOn,
  onPick,
}: {
  cookOn: string | null;
  onPick: (date: string | null) => void;
}) {
  const days = thisWeekDays();
  return (
    <div className="mt-2">
      {cookOn ? <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-olive">{weekdayLabel(cookOn) || cookOn}</p> : null}
      <div className="flex flex-wrap gap-1">
        {days.map((day) => (
          <button
            key={day.date}
            type="button"
            onClick={() => onPick(cookOn === day.date ? null : day.date)}
            className={`h-7 rounded-full px-2 text-[10px] font-semibold ${
              cookOn === day.date ? "bg-olive text-white" : "border border-rule text-muted"
            }`}
          >
            {day.short}
          </button>
        ))}
      </div>
    </div>
  );
}
