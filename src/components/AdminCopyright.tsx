"use client";

import { useEffect, useMemo, useState } from "react";

type Risk = "high" | "medium" | "review";
type Flag = "named-person" | "commercial-publisher" | "copied-method" | "source-page" | "social";
type Recipe = {
  id: number;
  title: string;
  feedName: string;
  sourceName: string;
  sourceUrl: string;
  active: boolean;
  flags: Flag[];
  risk: Risk;
  reasons: string[];
};
type Group = { key: string; name: string; risk: Risk; flags: Flag[]; reasons: string[]; recipes: Recipe[] };
type Review = {
  disclaimer: string;
  summary: { flagged: number; high: number; medium: number; review: number; house: number; hidden: number };
  groups: Group[];
};

const FLAG_LABEL: Record<Flag, string> = {
  "named-person": "Named cook",
  "commercial-publisher": "Publisher",
  "copied-method": "Copied method",
  "source-page": "Source page",
  social: "Social",
};

function riskClass(risk: Risk) {
  if (risk === "high") return "bg-pass text-white";
  if (risk === "medium") return "bg-gold text-ink";
  return "border border-rule text-muted";
}

export function AdminCopyright() {
  const [review, setReview] = useState<Review | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Risk | "all" | "hidden">("high");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState("");
  const [busy, setBusy] = useState("");

  async function load() {
    const res = await fetch("/api/cook/copyright");
    if (res.status === 403) {
      setError("Unlock Admin with the house PIN first.");
      setReview({ disclaimer: "", summary: { flagged: 0, high: 0, medium: 0, review: 0, house: 0, hidden: 0 }, groups: [] });
      return;
    }
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not load copyright review");
    setReview(data);
  }

  useEffect(() => {
    void load().catch((err) => setError(err instanceof Error ? err.message : "Could not load copyright review"));
  }, []);

  const groups = useMemo(() => {
    if (!review) return [];
    const needle = query.trim().toLowerCase();
    return review.groups
      .map((group) => {
        const recipes = group.recipes.filter((row) => {
          if (filter === "hidden") return !row.active;
          if (filter !== "all" && row.risk !== filter) return false;
          if (!needle) return true;
          return (
            row.title.toLowerCase().includes(needle) ||
            row.feedName.toLowerCase().includes(needle) ||
            row.sourceName.toLowerCase().includes(needle) ||
            group.name.toLowerCase().includes(needle)
          );
        });
        return { ...group, recipes };
      })
      .filter((group) => group.recipes.length);
  }, [filter, query, review]);

  async function setActive(ids: number[], active: boolean) {
    setBusy(ids.join(","));
    setError("");
    try {
      let data: (Review & { error?: string }) | null = null;
      for (let i = 0; i < ids.length; i += 300) {
        const res = await fetch("/api/cook/copyright", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: ids.slice(i, i + 300), active }),
        });
        data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Could not update recipes");
      }
      if (data?.groups) setReview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update recipes");
    } finally {
      setBusy("");
    }
  }

  if (!review) return <p className="text-sm text-olive">Checking recipes for copyright flags…</p>;

  const chip = (id: typeof filter, label: string) => (
    <button
      type="button"
      onClick={() => setFilter(id)}
      className={`rounded-full px-3 py-1 text-xs font-semibold ${filter === id ? "bg-olive text-white" : "border border-rule text-muted"}`}
    >
      {label}
    </button>
  );

  return (
    <section className="space-y-4">
      <p className="text-sm text-muted">{review.disclaimer}</p>
      <p className="text-sm">
        <span className="font-semibold text-pass">{review.summary.high} high</span>
        {` · ${review.summary.medium} medium · ${review.summary.review} catalog dumps · ${review.summary.house} house-written · ${review.summary.hidden} already hidden`}
      </p>
      <div className="flex flex-wrap gap-2">
        {chip("high", "High")}
        {chip("medium", "Medium")}
        {chip("review", "Catalog")}
        {chip("hidden", "Hidden")}
        {chip("all", "All flagged")}
      </div>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search Gordon Ramsay, a site, a dish"
        className="h-11 w-full rounded-xl border border-rule bg-card px-3 text-sm"
      />
      {!groups.length ? (
        <p className="text-sm text-muted">Nothing in this filter. House-written recipes stay off this list.</p>
      ) : (
        <ul className="space-y-2">
          {groups.map((group) => {
            const hidden = group.recipes.filter((row) => !row.active).length;
            const ids = group.recipes.map((row) => row.id);
            const showing = open === group.key;
            return (
              <li key={group.key} className="rounded-xl border border-rule bg-card">
                <button type="button" onClick={() => setOpen(showing ? "" : group.key)} className="flex w-full items-start gap-2 p-3 text-left">
                  <span className={`mt-0.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${riskClass(group.risk)}`}>
                    {group.risk}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-serif text-lg leading-tight">{group.name}</span>
                    <span className="block text-xs text-muted">
                      {group.recipes.length} {group.recipes.length === 1 ? "recipe" : "recipes"}
                      {hidden ? ` · ${hidden} hidden` : ""}
                      {` · ${group.flags.map((flag) => FLAG_LABEL[flag]).join(" · ")}`}
                    </span>
                  </span>
                </button>
                {showing ? (
                  <div className="border-t border-rule px-3 pb-3">
                    <p className="mt-2 text-sm text-muted">{group.reasons[0]}</p>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        disabled={Boolean(busy)}
                        onClick={() => void setActive(ids, false)}
                        className="text-xs font-semibold text-pass"
                      >
                        Hide all
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(busy)}
                        onClick={() => void setActive(ids, true)}
                        className="text-xs font-semibold text-olive"
                      >
                        Show all
                      </button>
                    </div>
                    <ul className="mt-2 divide-y divide-rule">
                      {group.recipes.map((row) => (
                        <li key={row.id} className="flex items-start gap-2 py-2">
                          <span className="min-w-0 flex-1">
                            <span className={`block text-sm ${row.active ? "" : "text-muted line-through"}`}>{row.title}</span>
                            <span className="block text-xs text-muted">
                              {row.feedName}
                              {row.sourceName ? ` · ${row.sourceName}` : ""}
                            </span>
                            {row.sourceUrl ? (
                              <a href={row.sourceUrl} target="_blank" rel="noreferrer" className="block truncate text-xs text-olive">
                                {row.sourceUrl}
                              </a>
                            ) : null}
                          </span>
                          <button
                            type="button"
                            disabled={Boolean(busy)}
                            onClick={() => void setActive([row.id], !row.active)}
                            className={`shrink-0 text-xs font-semibold ${row.active ? "text-pass" : "text-olive"}`}
                          >
                            {row.active ? "Hide" : "Show"}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      {error ? <p className="text-sm text-pass">{error}</p> : null}
    </section>
  );
}
