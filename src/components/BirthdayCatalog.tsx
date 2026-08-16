"use client";

import { useEffect, useState } from "react";
import { RecipePhoto } from "@/components/RecipePhoto";
import { DESSERT_CATEGORIES } from "@/lib/dessert-catalog";
import { DRINK_CATEGORIES } from "@/lib/drink-catalog";
import { SNACK_CATEGORIES } from "@/lib/snack-catalog";
import type { BirthdayKind } from "@/lib/birthday-kinds";

type Hit = { id: number; title: string; category: string; imageUrl: string };

const CATS: Record<BirthdayKind, string[]> = {
  recipe: [],
  dessert: DESSERT_CATEGORIES,
  drink: DRINK_CATEGORIES,
  snack: SNACK_CATEGORIES,
};

export function resolveBirthdayPhoto(kind: BirthdayKind) {
  if (kind === "dessert") return "/api/desserts/image";
  if (kind === "drink") return "/api/drinks/image";
  if (kind === "snack") return "/api/snacks/image";
  return "";
}

export function BirthdayCatalog({
  kind,
  picked,
  busy,
  onToggle,
}: {
  kind: BirthdayKind;
  picked: Set<number>;
  busy: boolean;
  onToggle: (itemId: number) => void;
}) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("All");
  const [hits, setHits] = useState<Hit[]>([]);

  useEffect(() => {
    setQ("");
    setCategory("All");
  }, [kind]);

  useEffect(() => {
    const t = setTimeout(() => {
      const params = new URLSearchParams({ kind, q, category });
      void fetch(`/api/birthday/catalog?${params}`)
        .then((res) => (res.ok ? res.json() : { items: [] }))
        .then((data) => setHits(data.items || []));
    }, 150);
    return () => clearTimeout(t);
  }, [kind, q, category]);

  const cats = CATS[kind];
  const photo = resolveBirthdayPhoto(kind);

  return (
    <div>
      {cats.length ? (
        <div className="chip-row mb-2 flex gap-2 overflow-x-auto pb-1">
          {cats.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setCategory(name)}
              className={`h-8 shrink-0 rounded-full px-3 text-xs font-semibold ${category === name ? "bg-olive text-white" : "bg-card text-muted"}`}
            >
              {name}
            </button>
          ))}
        </div>
      ) : null}
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={kind === "recipe" ? "Search meals" : "Search or pick below"}
        autoComplete="off"
        type="search"
        className="h-11 w-full rounded-xl border border-rule bg-card px-3 text-sm"
      />
      {kind === "recipe" && !q.trim() ? (
        <p className="mt-3 text-sm text-muted">Search a dish you want on your birthday.</p>
      ) : !hits.length ? (
        <p className="mt-3 text-sm text-muted">{q.trim() ? `Nothing matches “${q.trim()}”.` : "Nothing in this category."}</p>
      ) : (
        <ul className="mt-3 divide-y divide-rule rounded-xl border border-rule bg-card">
          {hits.map((row) => {
            const on = picked.has(row.id);
            return (
              <li key={row.id} className="flex items-center gap-2 p-2">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg">
                  <RecipePhoto
                    title={row.title}
                    cuisine={row.category}
                    imageUrl={row.imageUrl}
                    compact
                    resolve={Boolean(photo)}
                    resolveUrl={photo || undefined}
                  />
                </div>
                <span className="min-w-0 flex-1">
                  <span className="block font-serif text-lg capitalize leading-tight">{row.title}</span>
                  {row.category ? <span className="block text-xs capitalize text-muted">{row.category}</span> : null}
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onToggle(row.id)}
                  className={`shrink-0 rounded-full px-2 py-1 text-xs font-semibold ${on ? "bg-olive text-white" : "border border-rule"}`}
                >
                  {on ? "On my list" : "I want this"}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
