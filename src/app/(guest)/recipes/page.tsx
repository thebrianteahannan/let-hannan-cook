"use client";

import { FormEvent, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { HouseholdBar, useTogether } from "@/components/HouseholdBar";
import { RecipeLoading } from "@/components/RecipeLoading";
import { RecipePhoto } from "@/components/RecipePhoto";
import { RecipeCostLine, RecipeReadout } from "@/components/RecipeReadout";
import { RecipeRequest } from "@/components/RecipeRequest";
import { useKeepSpot } from "@/lib/keep-spot";
import { RECIPE_GROUPS, groupRecipePicks, recipeGroupKey, recipeReadyOrClose, type RecipeGroup } from "@/lib/recipe-groups";
import { loadRecipesHome, readRecipesCache, watchRecipesCache, writeRecipesCache, type RecipesHome } from "@/lib/recipes-cache";
import type { RecipeCard } from "@/lib/types";

type Mode = "meal" | "sauce" | "dessert";

function cookedIds(data: { mineIds?: number[]; recipes?: { id: number }[] }) {
  if (Array.isArray(data.mineIds)) return data.mineIds;
  return (data.recipes || []).map((row) => row.id);
}

export default function RecipesPage() {
  const router = useRouter();
  const cached = useSyncExternalStore(watchRecipesCache, readRecipesCache, () => null);
  const [home, setHome] = useState<RecipesHome | null>(null);
  const [draft, setDraft] = useState("");
  const [category, setCategory] = useState("");
  const [group, setGroup] = useState<RecipeGroup>("cuisine");
  const [mode, setMode] = useState<Mode>("meal");
  const [open, setOpen] = useState<RecipeCard | null>(null);
  const [match, setMatch] = useState<{ have: string[]; missing: string[]; canMake: boolean } | null>(null);
  const [error, setError] = useState("");
  const [kitchens, setKitchens] = useState(false);
  const [busy, setBusy] = useState(false);
  const [together, setTogether] = useTogether();
  const [searchOpen, setSearchOpen] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const data = home ?? cached;
  const catalog = data?.recipes || null;
  const again = new Set(data?.againIds || []);
  const want = new Set(data?.interestedIds || []);
  const canMark = Boolean(data?.canMark);
  useKeepSpot(Boolean(open));

  function apply(next: RecipesHome) {
    setHome(next);
    writeRecipesCache(next);
  }

  async function loadAgain() {
    const res = await fetch("/api/museum");
    if (!res.ok) return;
    const body = await res.json();
    const base = home ?? cached;
    if (!base) return;
    apply({ ...base, againIds: cookedIds(body) });
  }

  async function reload(force = false) {
    const result = await loadRecipesHome(force);
    if (result === "unauthorized") {
      router.replace("/");
      return;
    }
    if (result) setHome(result);
  }

  useEffect(() => {
    void reload();
  }, [router]);

  useEffect(() => {
    if (group !== "ready") return;
    setBusy(true);
    void reload(true).finally(() => setBusy(false));
  }, [group]); // refresh Ready against the current Just mine / Together pantry

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  const scoped = useMemo(() => {
    if (!catalog) return [];
    return catalog.filter((row) => (row.dishKind || "meal") === mode);
  }, [catalog, mode]);

  const noun = mode === "sauce" ? "sauce" : mode === "dessert" ? "dessert" : "recipe";
  const nouns = mode === "sauce" ? "sauces" : mode === "dessert" ? "desserts" : "recipes";

  const categories = useMemo(() => groupRecipePicks(scoped, group), [scoped, group]);

  const readyTogether = together && group === "ready";
  const matches = useMemo(() => {
    const needle = draft.trim().toLowerCase();
    if (readyTogether && !needle && !category) {
      return scoped
        .filter(recipeReadyOrClose)
        .sort((a, b) => (a.missing?.length || 0) - (b.missing?.length || 0) || a.title.localeCompare(b.title));
    }
    if (!needle && !category) return [];
    return scoped
      .filter((c) => {
        if (readyTogether && !recipeReadyOrClose(c)) return false;
        if (category && recipeGroupKey(c, group) !== category) return false;
        if (!needle) return true;
        return c.title.toLowerCase().includes(needle) || c.cuisine.toLowerCase().includes(needle) || c.protein.toLowerCase().includes(needle);
      })
      .sort((a, b) => Number(b.title.toLowerCase().startsWith(needle)) - Number(a.title.toLowerCase().startsWith(needle)) || a.title.localeCompare(b.title));
  }, [scoped, draft, category, group, readyTogether]);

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
    const base = home ?? cached;
    if (!base) return;
    apply({
      ...base,
      interestedIds: has ? base.interestedIds.filter((row) => row !== id) : [id, ...base.interestedIds.filter((row) => row !== id)],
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
    const base = home ?? cached;
    if (!base) return;
    apply({
      ...base,
      againIds: has ? base.againIds.filter((row) => row !== id) : [id, ...base.againIds.filter((row) => row !== id)],
    });
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
  }

  if (!data) {
    return <RecipeLoading />;
  }

  return (
    <>
    <main hidden={Boolean(open)} className="mx-auto max-w-lg px-4 pb-10 pt-6">
      <div className="flex items-start justify-between gap-3">
        <h1 className="font-serif text-4xl">Recipes</h1>
        <div className="flex shrink-0 gap-1">
          <button
            type="button"
            onClick={() => {
              setSearchOpen((on) => {
                if (on) setDraft("");
                return !on;
              });
            }}
            aria-label={searchOpen ? "Close search" : "Search recipes"}
            aria-expanded={searchOpen}
            className={`grid h-10 w-10 place-items-center rounded-xl border ${searchOpen ? "border-olive bg-olive text-white" : "border-rule bg-card text-muted"}`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" />
              <path d="m16 16 4.5 4.5" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setRequestOpen((on) => !on)}
            aria-label={requestOpen ? "Close request" : `Request a ${noun}`}
            aria-expanded={requestOpen}
            className={`grid h-10 w-10 place-items-center rounded-xl border ${requestOpen ? "border-olive bg-olive text-white" : "border-rule bg-card text-muted"}`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
          {group === "ready" ? (
            <button
              type="button"
              onClick={() => setKitchens((on) => !on)}
              aria-label={kitchens ? "Hide family" : together ? "Family, together" : "Family"}
              aria-pressed={kitchens}
              className={`grid h-10 w-10 place-items-center rounded-xl border ${together ? "border-olive bg-olive text-white" : kitchens ? "border-olive bg-card text-olive" : "border-rule bg-card text-muted"}`}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <circle cx="7.2" cy="7" r="2" />
                <circle cx="16.8" cy="7" r="2" />
                <path d="M4.6 18.5v-6.2c0-1 .8-1.8 1.8-1.8h-.8" />
                <path d="M19.4 18.5v-6.2c0-1-.8-1.8-1.8-1.8h-.8" />
                <path d="M7.2 12.3h9.6" />
              </svg>
            </button>
          ) : null}
        </div>
      </div>
      <p className="mt-1 text-muted">
        {readyTogether
          ? `Ready and close ${nouns} with food from everyone who's here. Mark cooked${canMark ? " or Menu+" : ""}.`
          : `${scoped.length} ${scoped.length === 1 ? noun : nouns} in the house. Pick how to group them, then a category. Mark cooked${canMark ? " or Menu+" : ""}.`}
      </p>
      {group === "ready" && kitchens ? (
        <HouseholdBar
          use="recipes"
          onScope={setTogether}
          onRevert={setTogether}
          onChange={() => {
            setBusy(true);
            setCategory("");
            void reload(true).finally(() => setBusy(false));
          }}
        />
      ) : null}
      <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl border border-rule bg-card p-1">
        <button
          type="button"
          onClick={() => {
            setMode("meal");
            setDraft("");
            setCategory("");
          }}
          className={`min-h-10 flex-1 rounded-lg px-1 text-sm font-semibold ${mode === "meal" ? "bg-olive text-white" : "text-muted"}`}
        >
          Dishes
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("dessert");
            setDraft("");
            setCategory("");
          }}
          className={`min-h-10 flex-1 rounded-lg px-1 text-sm font-semibold ${mode === "dessert" ? "bg-olive text-white" : "text-muted"}`}
        >
          Desserts
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("sauce");
            setDraft("");
            setCategory("");
          }}
          className={`min-h-10 flex-1 rounded-lg px-1 text-sm font-semibold ${mode === "sauce" ? "bg-olive text-white" : "text-muted"}`}
        >
          Sauces
        </button>
      </div>
      <div className="mt-3 flex gap-1 overflow-x-auto pb-1">
        {RECIPE_GROUPS.map((row) => (
          <button
            key={row.id}
            type="button"
            onClick={() => {
              setGroup(row.id);
              setCategory("");
            }}
            className={`h-8 shrink-0 rounded-full px-3 text-xs font-semibold ${group === row.id ? "bg-olive text-white" : "border border-rule bg-card text-muted"}`}
          >
            {row.label}
          </button>
        ))}
      </div>

      {searchOpen ? (
        <form onSubmit={onSubmit} className="mt-5">
          <input
            ref={searchRef}
            value={draft}
            onChange={(e) => {
              const next = e.target.value;
              setDraft(next);
              if (next.trim().toLowerCase() !== category) setCategory("");
            }}
            placeholder={mode === "sauce" ? "Search sauces" : mode === "dessert" ? "Search desserts" : "Search recipes"}
            autoComplete="off"
            type="search"
            className="h-11 w-full rounded-xl border border-rule bg-card px-3 text-sm"
          />
        </form>
      ) : null}
      {requestOpen ? (
        <RecipeRequest
          key={noun}
          canSuggestPhoto={canMark}
          hint={!matches.length && draft.trim() ? draft.trim() : ""}
          noun={noun}
        />
      ) : null}
      {category && !draft.trim() && !readyTogether ? (
        <button type="button" onClick={() => setCategory("")} className="mt-4 text-sm font-semibold capitalize text-olive">
          ← {category}
        </button>
      ) : null}
      {busy && group === "ready" ? (
        <p className="mt-4 text-sm text-olive">{together ? "Matching the family's food…" : "Matching your food…"}</p>
      ) : !draft.trim() && !category && !readyTogether ? (
        categories.length ? (
        <div className="mt-5 grid grid-cols-2 gap-2">
          {categories.map(([name, { count, sample }]) => (
            <button
              key={name}
              type="button"
              onClick={() => {
                setCategory(name);
                setDraft("");
              }}
              className="overflow-hidden rounded-xl border border-rule bg-card text-left"
            >
              <div className="h-24 w-full overflow-hidden">
                <RecipePhoto title={sample.title} cuisine={sample.cuisine} imageUrl={sample.imageUrl} compact />
              </div>
              <span className="block px-3 py-2">
                <span className="block font-serif text-lg capitalize leading-tight">{name}</span>
                <span className="text-xs text-muted">{count} {count === 1 ? noun : nouns}</span>
              </span>
            </button>
          ))}
        </div>
        ) : (
          <p className="mt-6 text-sm text-muted">No {nouns} in the house yet.</p>
        )
      ) : !matches.length ? (
        <p className="mt-6 text-sm text-muted">
          {draft.trim()
            ? `Nothing matches “${draft.trim()}”.`
            : readyTogether
              ? `Nothing ready or close with the family's food.`
              : "Nothing in this category."}
        </p>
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
                    <span className="block text-xs text-olive">
                      {readyTogether ? "The house has everything" : "You have everything in the latest pantry"}
                    </span>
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
                  {want.has(row.id) ? "Menu ✓" : "Menu+"}
                </button>
                ) : want.has(row.id) ? (
                  <span className="rounded-full bg-olive px-2 py-1 text-xs font-semibold text-white">Menu ✓</span>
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
            const base = home ?? cached;
            if (!base) return;
            apply({
              ...base,
              recipes: base.recipes.map((row) =>
                row.id === open.id
                  ? { ...row, missing: next.missing, cookCost: next.cookCost ?? row.cookCost, shopCost: next.shopCost ?? row.shopCost }
                  : row,
              ),
            });
          }}
        />
      </main>
    ) : null}
    </>
  );
}
