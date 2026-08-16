"use client";

import { useMemo, useState } from "react";
import { featureCounts, filterFeatureGroups, HOUSE_FEATURES } from "@/lib/house-features";

type Mode = "all" | "quiet" | "admin";

const MODES: { id: Mode; label: string }[] = [
  { id: "all", label: "All" },
  { id: "quiet", label: "Easy to miss" },
  { id: "admin", label: "Admin only" },
];

export function AdminGuide() {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<Mode>("all");
  const counts = featureCounts();
  const groups = useMemo(() => filterFeatureGroups(query, mode), [query, mode]);

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-rule bg-card p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-olive">House guide</p>
        <p className="mt-1 text-sm text-muted">
          {counts.total} features · {counts.quiet} easy to miss · {counts.admin} admin-only. This list lives in the app so it stays honest when we add something.
        </p>
        <label className="sr-only" htmlFor="guide-search">
          Search features
        </label>
        <input
          id="guide-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search — stars, Tailscale, allergies…"
          className="mt-3 h-11 w-full rounded-xl border border-rule bg-cream px-3 text-sm"
        />
        <div className="mt-3 flex flex-wrap gap-1">
          {MODES.map((row) => (
            <button
              key={row.id}
              type="button"
              onClick={() => setMode(row.id)}
              className={`h-8 rounded-full px-3 text-xs font-semibold ${mode === row.id ? "bg-olive text-white" : "bg-cream text-muted"}`}
            >
              {row.label}
            </button>
          ))}
        </div>
        {query || mode !== "all" ? null : (
          <div className="chip-row mt-3 flex gap-2 overflow-x-auto pb-1">
            {HOUSE_FEATURES.map((group) => (
              <a
                key={group.id}
                href={`#guide-${group.id}`}
                className="h-8 shrink-0 rounded-full bg-cream px-3 text-xs font-semibold leading-8 text-olive"
              >
                {group.title}
              </a>
            ))}
          </div>
        )}
      </div>

      {groups.length === 0 ? (
        <p className="text-sm text-muted">Nothing matches that search.</p>
      ) : (
        groups.map((group) => (
          <article key={group.id} id={`guide-${group.id}`} className="rounded-2xl border border-rule bg-card p-4">
            <h2 className="font-serif text-2xl">{group.title}</h2>
            <p className="mt-1 text-sm text-muted">{group.intro}</p>
            <ul className="mt-4 divide-y divide-rule">
              {group.items.map((item) => (
                <li key={item.name} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <h3 className="font-semibold">{item.name}</h3>
                    {item.quiet ? (
                      <span className="rounded-full bg-gold/30 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink">
                        Easy to miss
                      </span>
                    ) : null}
                    {item.who === "admin" ? (
                      <span className="rounded-full bg-olive/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-olive">
                        Admin
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-xs font-semibold text-olive">{item.where}</p>
                  <p className="mt-1 text-sm leading-relaxed text-ink">{item.blurb}</p>
                </li>
              ))}
            </ul>
          </article>
        ))
      )}
    </section>
  );
}
