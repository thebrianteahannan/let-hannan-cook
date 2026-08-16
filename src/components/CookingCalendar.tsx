"use client";

import { useState } from "react";
import { RecipePhoto } from "@/components/RecipePhoto";
import { thisWeekDays } from "@/lib/cook-week";
import type { InterestedEntry } from "@/lib/types";

export function CookingCalendar({
  recipes,
  onAssign,
}: {
  recipes: InterestedEntry[];
  onAssign: (id: number, snapshotId: number | null, cookOn: string | null) => void;
}) {
  const days = thisWeekDays();
  const [open, setOpen] = useState<string | null>(null);
  const picked = days.find((row) => row.date === open);

  return (
    <section className="mt-5">
      <p className="text-sm text-muted">This week. Tap a day, then pick a dish from Cooking.</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {days.map((day) => {
          const rows = recipes.filter((row) => row.cookOn === day.date);
          return (
            <button
              key={day.date}
              type="button"
              onClick={() => setOpen(day.date === open ? null : day.date)}
              className={`rounded-xl border p-3 text-left ${
                open === day.date ? "border-olive bg-olive/10" : day.today ? "border-olive bg-card" : "border-rule bg-card"
              }`}
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-olive">
                {day.label}
                {day.today ? " · today" : ""}
              </p>
              <p className="font-serif text-2xl leading-tight">{day.day}</p>
              {rows.length ? (
                <ul className="mt-2 space-y-1">
                  {rows.map((row) => (
                    <li key={`${row.snapshotId || "none"}-${row.id}`} className="truncate text-sm">
                      {row.title}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-muted">Nothing planned</p>
              )}
            </button>
          );
        })}
      </div>
      {picked ? (
        <div className="mt-4 rounded-2xl border border-rule bg-card p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-olive">Add to {picked.label}</p>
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
