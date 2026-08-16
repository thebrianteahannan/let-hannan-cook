"use client";

import { useState } from "react";
import { RecipePhoto } from "@/components/RecipePhoto";
import { pastDays, upcomingDays, type WeekDay } from "@/lib/cook-week";
import type { InterestedEntry } from "@/lib/types";

function DayChip({
  day,
  recipes,
  open,
  onOpen,
}: {
  day: WeekDay;
  recipes: InterestedEntry[];
  open: string | null;
  onOpen: (date: string) => void;
}) {
  const rows = recipes.filter((row) => row.cookOn === day.date);
  return (
    <button
      type="button"
      onClick={() => onOpen(day.date)}
      className={`flex min-w-[3.4rem] flex-1 flex-col items-center rounded-xl border px-1 py-2 ${
        open === day.date ? "border-olive bg-olive text-white" : day.today ? "border-olive bg-card" : "border-rule bg-card"
      }`}
    >
      <span className={`text-[10px] font-semibold uppercase tracking-wide ${open === day.date ? "text-white" : "text-olive"}`}>
        {day.short}
      </span>
      <span className="font-serif text-xl leading-none">{day.day}</span>
      <span className={`mt-1 text-[10px] ${open === day.date ? "text-white/80" : "text-muted"}`}>
        {rows.length ? `${rows.length}` : "—"}
      </span>
    </button>
  );
}

export function CookingCalendar({
  recipes,
  onAssign,
}: {
  recipes: InterestedEntry[];
  onAssign: (id: number, snapshotId: number | null, cookOn: string | null) => void;
}) {
  const ahead = upcomingDays();
  const earlier = pastDays();
  const [history, setHistory] = useState(false);
  const [open, setOpen] = useState<string | null>(ahead[0]?.date || null);
  const days = history ? [...earlier, ...ahead] : ahead;
  const picked = days.find((row) => row.date === open);
  const onDay = recipes.filter((row) => row.cookOn === picked?.date);

  return (
    <section className="mt-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted">Today through the next 7 days. Tap a day, then pick a dish.</p>
        <button
          type="button"
          onClick={() => setHistory((on) => !on)}
          aria-pressed={history}
          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
            history ? "bg-olive text-white" : "border border-rule text-muted"
          }`}
        >
          {history ? "Hide earlier" : "Earlier days"}
        </button>
      </div>
      <div className="mt-3 flex gap-1 overflow-x-auto pb-1">
        {days.map((day) => (
          <DayChip
            key={day.date}
            day={day}
            recipes={recipes}
            open={open}
            onOpen={(date) => setOpen(date === open ? null : date)}
          />
        ))}
      </div>
      {picked ? (
        <div className="mt-4 rounded-2xl border border-rule bg-card p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-olive">
            {picked.today ? "Today" : picked.label} {picked.day}
          </p>
          {onDay.length ? (
            <ul className="mt-2 space-y-1 text-sm">
              {onDay.map((row) => (
                <li key={`${row.snapshotId || "none"}-${row.id}`}>{row.title}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted">Nothing planned</p>
          )}
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-olive">Add a dish</p>
          {!recipes.length ? (
            <p className="mt-2 text-sm text-muted">Mark something Cooking first.</p>
          ) : (
            <ul className="mt-2 divide-y divide-rule">
              {recipes.map((row) => {
                const on = row.cookOn === picked.date;
                return (
                  <li key={`${row.snapshotId || "none"}-${row.id}`}>
                    <button
                      type="button"
                      onClick={() => onAssign(row.id, row.snapshotId, on ? null : picked.date)}
                      className="flex w-full items-center gap-2 py-2 text-left"
                    >
                      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg">
                        <RecipePhoto title={row.title} cuisine={row.cuisine} imageUrl={row.imageUrl} compact />
                      </div>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{row.title}</span>
                        <span className="text-xs text-muted">{on ? "On this day · tap to clear" : "Tap to add"}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </section>
  );
}
