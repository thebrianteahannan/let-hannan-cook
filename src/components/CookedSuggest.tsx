"use client";

import { useEffect, useState } from "react";
import { RecipePhoto } from "@/components/RecipePhoto";

type Idea = {
  id: number;
  title: string;
  cuisine: string;
  protein: string;
  imageUrl: string;
  cookTimeMin: number;
  why: string;
};

export function CookedSuggest({ onPick }: { onPick: (id: number) => void }) {
  const [rows, setRows] = useState<Idea[] | null>(null);
  const [cooked, setCooked] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    void fetch("/api/museum/suggest")
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Could not load ideas"))))
      .then((data) => {
        if (!alive) return;
        setCooked(data.cooked || 0);
        setRows(data.suggestions || []);
      })
      .catch((err) => {
        if (alive) setError(err instanceof Error ? err.message : "Could not load ideas");
      });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <section className="mt-4 rounded-2xl border border-rule bg-card p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-olive">Try next</p>
      <p className="mt-1 text-sm text-muted">From dinners already on Cooked — cuisine, protein, shared ingredients, and your stars.</p>
      {error ? <p className="mt-3 text-sm text-pass">{error}</p> : null}
      {rows == null && !error ? <p className="mt-3 text-sm text-muted">Finding dishes like yours…</p> : null}
      {rows && !cooked ? (
        <p className="mt-3 text-sm text-muted">Add a few cooked recipes first. This button uses that list to suggest more.</p>
      ) : null}
      {rows && cooked && !rows.length ? (
        <p className="mt-3 text-sm text-muted">Nothing new looks close yet. Cook a couple more styles and try again.</p>
      ) : null}
      {rows?.length ? (
        <ul className="mt-3 divide-y divide-rule">
          {rows.map((row) => (
            <li key={row.id}>
              <button type="button" onClick={() => onPick(row.id)} className="flex w-full items-center gap-3 py-3 text-left">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg">
                  <RecipePhoto title={row.title} cuisine={row.cuisine} imageUrl={row.imageUrl} compact />
                </div>
                <span className="min-w-0">
                  <span className="block font-serif text-lg leading-tight">{row.title}</span>
                  <span className="block text-xs capitalize text-muted">
                    {row.cuisine}
                    {row.protein ? ` · ${row.protein}` : ""} · {row.cookTimeMin} min
                  </span>
                  <span className="mt-0.5 block text-sm text-olive">{row.why}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
