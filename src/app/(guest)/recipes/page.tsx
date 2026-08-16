"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { RecipeLoading } from "@/components/RecipeLoading";
import { RecipePhoto } from "@/components/RecipePhoto";
import { RecipeCostLine, RecipeReadout } from "@/components/RecipeReadout";
import { RecipeRequest } from "@/components/RecipeRequest";
import { useKeepSpot } from "@/lib/keep-spot";
import type { RecipeCard } from "@/lib/types";

type RecipePick = {
  id: number;
  title: string;
  cuisine: string;
  imageUrl: string;
  cookTimeMin: number;
  protein: string;
  missing: string[];
  cookCost: number;
  shopCost: number;
  variantNote?: string;
};

function cookedIds(data: { mineIds?: number[]; recipes?: { id: number }[] }) {
  if (Array.isArray(data.mineIds)) return data.mineIds;
  return (data.recipes || []).map((row) => row.id);
}

export default function RecipesPage() {
  const router = useRouter();
  const [catalog, setCatalog] = useState<RecipePick[] | null>(null);
  const [again, setAgain] = useState<Set<number>>(new Set());
  const [want, setWant] = useState<Set<number>>(new Set());
  const [canMark, setCanMark] = useState(false);
  const [draft, setDraft] = useState("");
  const [category, setCategory] = useState("");
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<RecipeCard | null>(null);
  const [match, setMatch] = useState<{ have: string[]; missing: string[]; canMake: boolean } | null>(null);
  const [error, setError] = useState("");
  useKeepSpot(Boolean(open));

  async function loadAgain() {
    const res = await fetch("/api/museum");
    if (!res.ok) return;
    const data = await res.json();
    setAgain(new Set(cookedIds(data)));
  }

  useEffect(() => {
    void Promise.all([
      fetch("/api/browse").then((res) => {
        if (res.status === 401) {
          router.replace("/");
          return { recipes: [] };
        }
        return res.json();
      }),
      fetch("/api/museum").then((res) => (res.ok ? res.json() : { recipes: [] })),
      fetch("/api/pantry/interested").then((res) => (res.ok ? res.json() : { recipes: [] })),
    ]).then(([browse, museum, interested]) => {
      setCatalog(browse.recipes || []);
      setAgain(new Set(cookedIds(museum)));
      setWant(new Set((interested.recipes || []).filter((r: { snapshotId: number | null }) => r.snapshotId == null).map((r: { id: number }) => r.id)));
      setCanMark(Boolean(interested.canMark));
    }).catch(() => setCatalog([]));
  }, [router]);

  const categories = useMemo(() => {
    if (!catalog) return [];
    const groups = new Map<string, { count: number; sample: RecipePick }>();
    for (const row of catalog) {
      const key = row.cuisine.trim() || "other";
      const cur = groups.get(key);
      if (!cur) groups.set(key, { count: 1, sample: row });
      else cur.count += 1;
    }
    return [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [catalog]);

  const matches = useMemo(() => {
    if (!catalog) return [];
    if (all) return [...catalog].sort((a, b) => b.id - a.id);
    const needle = draft.trim().toLowerCase();
    if (!needle && !category) return [];
    return catalog
      .filter((c) => {
        if (category && (c.cuisine.trim() || "other") !== category) return false;
        if (!needle) return true;
        return c.title.toLowerCase().includes(needle) || c.cuisine.toLowerCase().includes(needle) || c.protein.toLowerCase().includes(needle);
      })
      .sort((a, b) => Number(b.title.toLowerCase().startsWith(needle)) - Number(a.title.toLowerCase().startsWith(needle)) || a.title.localeCompare(b.title));
  }, [all, catalog, draft, category]);

  async function openRecipe(id: number) {
    setError("");
    const res = await fetch(`/api/recipes/${id}`);
    if (res.status === 401) {
      router.replace("/");
      return;
    }
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not open recipe");
    setOpen(data.recipe as RecipeCard);
    setMatch(data.match || null);
  }

  async function toggleWant(id: number) {
    const has = want.has(id);
    setError("");
    const res = await fetch("/api/pantry/interested", {
      method: has ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipeId: id, source: "recipes" }),
    });
    if (res.status === 401) {
      router.replace("/");
      return;
    }
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "Could not update");
    }
    setWant((prev) => {
      const next = new Set(prev);
      if (has) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function toggleAgain(id: number) {
    const has = again.has(id);
    setError("");
    const res = await fetch("/api/museum", {
      method: has ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipeId: id }),
    });
    if (res.status === 401) {
      router.replace("/");
      return;
    }
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "Could not update");
    }
    setAgain((prev) => {
      const next = new Set(prev);
      if (has) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
  }

  if (!catalog) {
    return <RecipeLoading />;
  }

  return (
    <>
    <main hidden={Boolean(open)} className="mx-auto max-w-lg px-4 pb-10 pt-6">
      <div className="flex items-start justify-between gap-3">
        <h1 className="font-serif text-4xl">Recipes</h1>
        <button
          type="button"
          onClick={() => {
            setAll((on) => !on);
            setDraft("");
            setCategory("");
          }}
          aria-label={all ? "Back to categories" : "All recipes"}
          aria-expanded={all}
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border ${all ? "border-olive bg-olive text-white" : "border-rule bg-card text-muted"}`}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M5 7h14M5 12h14M5 17h14" />
          </svg>
        </button>
      </div>
      <p className="mt-1 text-muted">
        {catalog.length} {catalog.length === 1 ? "recipe" : "recipes"} in the house. Search or pick a category. Mark cooked{canMark ? " or cooking" : ""}.
      </p>

      <form onSubmit={onSubmit} className="mt-5">
        <input
          value={draft}
          onChange={(e) => {
            const next = e.target.value;
            setDraft(next);
            setAll(false);
            if (next.trim().toLowerCase() !== category) setCategory("");
          }}
          placeholder="Search recipes"
          autoComplete="off"
          type="search"
          className="h-11 w-full rounded-xl border border-rule bg-card px-3 text-sm"
        />
      </form>
      <RecipeRequest
        canSuggestPhoto={canMark}
        hint={!all && !matches.length && draft.trim() ? draft.trim() : ""}
      />

      {!draft.trim() && !category && !all ? (
        <div className="mt-5 grid grid-cols-2 gap-2">
          {categories.map(([name, { count, sample }]) => (
            <button
              key={name}
              type="button"
              onClick={() => {
                setCategory(name);
                setDraft(name);
              }}
              className="overflow-hidden rounded-xl border border-rule bg-card text-left"
            >
              <div className="h-24 w-full overflow-hidden">
                <RecipePhoto title={sample.title} cuisine={sample.cuisine} imageUrl={sample.imageUrl} compact />
              </div>
              <span className="block px-3 py-2">
                <span className="block font-serif text-lg capitalize leading-tight">{name}</span>
                <span className="text-xs text-muted">{count} {count === 1 ? "recipe" : "recipes"}</span>
              </span>
            </button>
          ))}
        </div>
      ) : !matches.length ? (
        <p className="mt-6 text-sm text-muted">{draft.trim() ? `Nothing matches “${draft.trim()}”.` : "Nothing in this category."}</p>
      ) : (
        <ul className="mt-5 divide-y divide-rule rounded-xl border border-rule bg-card">
          {matches.map((row) => (
            <li key={row.id} className="flex items-center gap-2 p-2">
              <button type="button" onClick={() => void openRecipe(row.id).catch((err) => setError(err instanceof Error ? err.message : "Could not open recipe"))} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg">
                  <RecipePhoto title={row.title} cuisine={row.cuisine} imageUrl={row.imageUrl} compact />
                </div>
                <span className="min-w-0">
                    <span className="block font-serif text-lg leading-tight">{row.title}</span>
                    <span className="block text-xs capitalize text-muted">
                      {row.variantNote ? `${row.variantNote} · ` : ""}
                      {row.cuisine}
                    {row.protein ? ` · ${row.protein}` : ""} · {row.cookTimeMin} min
                  </span>
                  <RecipeCostLine cook={row.cookCost} shop={row.shopCost} />
                  {(row.missing || []).length ? (
                    <span className="block text-xs text-pass">Missing: {row.missing.join(", ")}</span>
                  ) : (
                    <span className="block text-xs text-olive">You have everything in the latest pantry</span>
                  )}
                </span>
              </button>
              <span className="flex shrink-0 flex-col gap-1">
                {canMark ? (
                <button
                  type="button"
                  onClick={() => void toggleWant(row.id).catch((err) => setError(err instanceof Error ? err.message : "Could not update"))}
                  className={`rounded-full px-2 py-1 text-xs font-semibold ${want.has(row.id) ? "bg-olive text-white" : "border border-rule"}`}
                >
                  {want.has(row.id) ? "Cooking ✓" : "Cooking"}
                </button>
                ) : want.has(row.id) ? (
                  <span className="rounded-full bg-olive px-2 py-1 text-xs font-semibold text-white">Cooking ✓</span>
                ) : null}
                <button
                  type="button"
                  onClick={() => void toggleAgain(row.id).catch((err) => setError(err instanceof Error ? err.message : "Could not update"))}
                  className={`rounded-full px-2 py-1 text-xs font-semibold ${again.has(row.id) ? "bg-terracotta text-white" : "border border-rule"}`}
                >
                  {again.has(row.id) ? "Cooked ✓" : "Cooked"}
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {error ? <p className="mt-4 text-sm text-pass">{error}</p> : null}
    </main>
    {open ? (
      <main className="mx-auto max-w-lg px-4 pb-10 pt-6">
        <RecipeReadout
          recipe={open}
          match={match}
          interested={want.has(open.id)}
          onBack={() => {
            setOpen(null);
            setMatch(null);
            void loadAgain();
          }}
          onToggle={canMark ? () => void toggleWant(open.id).catch((err) => setError(err instanceof Error ? err.message : "Could not update")) : undefined}
          onRecipeChange={(next) => {
            setOpen(next);
            setMatch(null);
          }}
          onPantryChange={(next) => {
            setMatch(next);
            setCatalog((rows) =>
              rows?.map((row) =>
                row.id === open.id
                  ? { ...row, missing: next.missing, cookCost: next.cookCost ?? row.cookCost, shopCost: next.shopCost ?? row.shopCost }
                  : row,
              ) || rows,
            );
          }}
        />
      </main>
    ) : null}
    </>
  );
}
