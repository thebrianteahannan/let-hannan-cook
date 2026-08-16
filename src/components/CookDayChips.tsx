"use client";

import { dayFromDate, upcomingDays, weekdayLabel } from "@/lib/cook-week";

export function CookDayChips({
  cookOn,
  onPick,
}: {
  cookOn: string | null;
  onPick: (date: string | null) => void;
}) {
  const days = upcomingDays();
  const extra = cookOn && !days.some((day) => day.date === cookOn) ? dayFromDate(cookOn) : null;
  const line = extra ? [extra, ...days] : days;
  return (
    <div className="mt-2">
      {cookOn ? <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-olive">{weekdayLabel(cookOn) || cookOn}</p> : null}
      <div className="flex flex-wrap gap-1">
        {line.map((day) => (
          <button
            key={day.date}
            type="button"
            onClick={() => onPick(cookOn === day.date ? null : day.date)}
            className={`h-7 rounded-full px-2 text-[10px] font-semibold ${
              cookOn === day.date ? "bg-olive text-white" : "border border-rule text-muted"
            }`}
          >
            {day.today ? "Today" : day.short}
          </button>
        ))}
      </div>
    </div>
  );
}
