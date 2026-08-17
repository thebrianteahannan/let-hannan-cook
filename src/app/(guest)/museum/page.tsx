"use client";

import { FormEvent, KeyboardEvent, PointerEvent, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { CookedRows, type CookedRow } from "@/components/CookedRows";
import { CookedSuggest } from "@/components/CookedSuggest";
import { HouseholdBar, useTogether } from "@/components/HouseholdBar";
import { PageLoading } from "@/components/PageLoading";
import { RecipePhoto } from "@/components/RecipePhoto";
import { RecipeReadout, type RecipeMatchInfo } from "@/components/RecipeReadout";
import { loadCookedHome, readCookedCache, watchCookedCache, writeCookedCache, type CookedHome, type CookedPick } from "@/lib/cooked-cache";
import { useKeepSpot } from "@/lib/keep-spot";
import type { RecipeCard } from "@/lib/types";

type MuseumEntry = CookedRow;

export default function MuseumPage() {
  const router = useRouter();
  const cached = useSyncExternalStore(watchCookedCache, readCookedCache, () => null);
  const [home, setHome] = useState<CookedHome | null>(null);
  const [draft, setDraft] = useState("");
  const [highlight, setHighlight] = useState(-1);
  const [detail, setDetail] = useState<MuseumEntry | null>(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [all, setAll] = useState(true);
  const [category, setCategory] = useState("");
  const [dragId, setDragId] = useState<number | null>(null);
  const [kitchens, setKitchens] = useState(false);
  const [together, setTogether] = useTogether();
  const [ideas, setIdeas] = useState(false);
  const [idea, setIdea] = useState<{ recipe: RecipeCard; match: RecipeMatchInfo } | null>(null);
  const listRef = useRef<MuseumEntry[]>([]);
  const dragIdRef = useRef<number | null>(null);
  const data = home ?? cached;
  const recipes = data?.recipes || null;
  const catalog = data?.catalog || [];
  const want = new Set(data?.interestedIds || []);
  const canMark = Boolean(data?.canMark);
  useKeepSpot(Boolean(idea || detail));

  function applyMuseum(next: { recipes?: MuseumEntry[]; catalog?: CookedPick[] }) {
    setHome((prev) => {
      const base = prev ?? cached ?? { recipes: [], catalog: [], interestedIds: [], canMark: false };
      const merged = { ...base, recipes: next.recipes || base.recipes, catalog: next.catalog || base.catalog };
      listRef.current = merged.recipes;
      writeCookedCache(merged);
      return merged;
    });
  }

  async function load(force = false) {
    const result = await loadCookedHome(force);
    if (result === "unauthorized") {
      router.replace("/");
      return;
    }
    if (result) {
      listRef.current = result.recipes;
      setHome(result);
    }
  }

  useEffect(() => {
    void load();
  }, [router]);

  useEffect(() => {
    if (data) listRef.current = data.recipes;
  }, [data]);

  const have = new Set((recipes || []).map((r) => r.id));
  const categories = useMemo(() => {
    if (!recipes) return [];
    const groups = new Map<string, { count: number; sample: MuseumEntry }>();
    for (const row of recipes) {
      const key = row.cuisine.trim() || "other";
      const cur = groups.get(key);
      if (!cur) groups.set(key, { count: 1, sample: row });
      else cur.count += 1;
    }
    return [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [recipes]);
  const shown = useMemo(() => {
    if (!recipes) return [];
    if (all || !category) return recipes;
    return recipes.filter((row) => (row.cuisine.trim() || "other") === category);
  }, [all, category, recipes]);
  const suggestions = useMemo(() => {
    const needle = draft.trim().toLowerCase();
    if (!needle) return [];
    return catalog
      .filter((c) => !have.has(c.id) && c.title.toLowerCase().includes(needle))
      .sort((a, b) => Number(b.title.toLowerCase().startsWith(needle)) - Number(a.title.toLowerCase().startsWith(needle)) || a.title.localeCompare(b.title))
      .slice(0, 8);
  }, [catalog, draft, recipes]);

  async function suggestRecipe(name: string) {
    setError("");
    setNote("");
    const res = await fetch("/api/suggestions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "recipe", name }),
    });
    if (res.status === 401) {
      router.replace("/");
      return;
    }
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not suggest");
    setDraft("");
    setHighlight(-1);
    setNote("Suggested. An admin will decide whether to add it.");
  }

  async function addRecipe(id: number) {
    setError("");
    setNote("");
    const res = await fetch("/api/museum", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipeId: id }),
    });
    if (res.status === 401) {
      router.replace("/");
      return;
    }
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not add to cooked");
    applyMuseum({ recipes: (data.recipes || []) as MuseumEntry[], catalog: data.catalog || [] });
    setDraft("");
    setHighlight(-1);
  }

  async function toggleWant(id: number) {
    const has = want.has(id);
    setError("");
    const res = await fetch("/api/pantry/interested", {
      method: has ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipeId: id, source: "museum" }),
    });
    if (res.status === 401) {
      router.replace("/");
      return;
    }
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "Could not update");
    }
    setHome((prev) => {
      const base = prev ?? cached;
      if (!base) return prev;
      const next = {
        ...base,
        interestedIds: has ? base.interestedIds.filter((row) => row !== id) : [id, ...base.interestedIds.filter((row) => row !== id)],
      };
      writeCookedCache(next);
      return next;
    });
  }

  async function rateRecipe(id: number, stars: number) {
    setError("");
    applyMuseum({ recipes: listRef.current.map((row) => (row.id === id ? { ...row, myStars: stars } : row)) });
    const res = await fetch("/api/museum", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipeId: id, stars }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not save stars");
    applyMuseum({ recipes: (data.recipes || []) as MuseumEntry[], catalog: data.catalog || catalog });
  }

  async function removeRecipe(id: number) {
    setError("");
    const res = await fetch("/api/museum", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipeId: id }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not remove from cooked");
    applyMuseum({ recipes: (data.recipes || []) as MuseumEntry[], catalog: data.catalog || [] });
    if (detail?.id === id) setDetail(null);
  }

  function moveRow(overId: number) {
    const id = dragIdRef.current;
    if (id == null || id === overId) return;
    const current = listRef.current;
    const from = current.findIndex((r) => r.id === id);
    const to = current.findIndex((r) => r.id === overId);
    if (from < 0 || to < 0) return;
    const next = [...current];
    const [row] = next.splice(from, 1);
    next.splice(to, 0, row);
    applyMuseum({ recipes: next });
  }

  async function saveOrder(list: MuseumEntry[]) {
    const res = await fetch("/api/museum", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: list.map((r) => r.id) }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not save the order");
    applyMuseum({ recipes: (data.recipes || list) as MuseumEntry[], catalog: data.catalog || catalog });
  }

  function onHandlePointerDown(id: number, e: PointerEvent<HTMLSpanElement>) {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragIdRef.current = id;
    setDragId(id);
  }

  function onHandlePointerMove(e: PointerEvent<HTMLSpanElement>) {
    if (dragIdRef.current == null) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const row = el?.closest("[data-museum-id]");
    if (row instanceof HTMLElement && row.dataset.museumId) moveRow(Number(row.dataset.museumId));
  }

  function onHandlePointerUp() {
    if (dragIdRef.current == null) return;
    dragIdRef.current = null;
    setDragId(null);
    void saveOrder(listRef.current).catch((err) => {
      setError(err instanceof Error ? err.message : "Could not save the order");
      void load();
    });
  }

  async function openIdea(id: number) {
    setError("");
    const res = await fetch(`/api/recipes/${id}`);
    if (res.status === 401) {
      router.replace("/");
      return;
    }
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not open recipe");
    setIdea({ recipe: data.recipe as RecipeCard, match: data.match });
  }

  function onAdd(e: FormEvent) {
    e.preventDefault();
    const needle = draft.trim();
    if (!needle) return;
    if (!suggestions.length || highlight === suggestions.length) {
      void suggestRecipe(needle).catch((err) => setError(err instanceof Error ? err.message : "Could not suggest"));
      return;
    }
    const pick = highlight >= 0 ? suggestions[highlight] : suggestions[0];
    if (pick) void addRecipe(pick.id).catch((err) => setError(err instanceof Error ? err.message : "Could not add"));
  }

  function onDraftKey(e: KeyboardEvent<HTMLInputElement>) {
    const choices = suggestions.length + (draft.trim() ? 1 : 0);
    if (e.key === "ArrowDown" && choices) {
      e.preventDefault();
      setHighlight((h) => (h + 1) % choices);
    } else if (e.key === "ArrowUp" && choices) {
      e.preventDefault();
      setHighlight((h) => (h <= 0 ? choices - 1 : h - 1));
    } else if (e.key === "Escape") {
      setHighlight(-1);
    }
  }

  if (!recipes) {
    return <PageLoading page="cooked" />;
  }

  const open = detail ? recipes.find((r) => r.id === detail.id) || detail : null;

  return (
    <>
    <main hidden={Boolean(idea || open)} className="mx-auto max-w-lg px-4 pb-10 pt-6">
      <div className="flex items-start justify-between gap-3">
        <h1 className="font-serif text-4xl">Cooked</h1>
        <div className="flex shrink-0 gap-1">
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
              <path d="M4.6 18.5v-6.2c0-1 .8-1.8 1.8-1.8h.8" />
              <path d="M19.4 18.5v-6.2c0-1-.8-1.8-1.8-1.8h-.8" />
              <path d="M7.2 12.3h9.6" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setIdeas((on) => !on)}
            aria-label={ideas ? "Hide recipe ideas" : "Recipes you might like"}
            aria-pressed={ideas}
            className={`grid h-10 w-10 place-items-center rounded-xl border ${ideas ? "border-olive bg-olive text-white" : "border-rule bg-card text-muted"}`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M12 3l1.2 3.6L17 8l-3.8 1.4L12 13l-1.2-3.6L7 8l3.8-1.4L12 3z" />
              <path d="M18.5 14l.6 1.8L21 16.5l-1.9.7-.6 1.8-.6-1.8-1.9-.7 1.9-.7.6-1.8z" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => {
              setAll((on) => !on);
              setCategory("");
            }}
            aria-label={all ? "Back to categories" : "All cooked"}
            aria-expanded={all}
            className={`grid h-10 w-10 place-items-center rounded-xl border ${all ? "border-olive bg-olive text-white" : "border-rule bg-card text-muted"}`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              {all ? (
                <path d="M5 5h6v6H5zM13 5h6v6h-6zM5 13h6v6H5zM13 13h6v6h-6z" />
              ) : (
                <path d="M5 7h14M5 12h14M5 17h14" />
              )}
            </svg>
          </button>
        </div>
      </div>
      <p className="mt-1 text-muted">Recipes the house has already made. After dinner, tap stars so we know what to make again.</p>
      {kitchens ? (
        <HouseholdBar
          use="cooked"
          onScope={setTogether}
          onRevert={setTogether}
          onChange={() => void load(true)}
        />
      ) : null}
      {ideas ? (
        <CookedSuggest
          onPick={(id) => void openIdea(id).catch((err) => setError(err instanceof Error ? err.message : "Could not open recipe"))}
        />
      ) : null}

      <form onSubmit={onAdd} className="relative mt-5 flex gap-2">
        <div className="relative min-w-0 flex-1">
          <input
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setHighlight(-1);
              setNote("");
            }}
            onKeyDown={onDraftKey}
            placeholder="Search the house recipes"
            autoComplete="off"
            className="h-11 w-full rounded-xl border border-rule bg-card px-3 text-sm"
          />
          {draft.trim() ? (
            <ul className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-rule bg-card shadow-sm">
              {suggestions.map((item, i) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => void addRecipe(item.id).catch((err) => setError(err instanceof Error ? err.message : "Could not add"))}
                    className={`flex w-full items-center gap-2 px-2 py-2 text-left ${i === highlight ? "bg-olive/15" : ""}`}
                  >
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg">
                      <RecipePhoto title={item.title} cuisine={item.cuisine} imageUrl={item.imageUrl} compact />
                    </div>
                    <span className="min-w-0">
                      <span className="block text-sm">{item.title}</span>
                      <span className="block text-xs capitalize text-muted">
                        {item.cuisine} · {item.cookTimeMin} min
                      </span>
                    </span>
                  </button>
                </li>
              ))}
              <li className="sticky bottom-0 border-t border-rule bg-card">
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => void suggestRecipe(draft.trim()).catch((err) => setError(err instanceof Error ? err.message : "Could not suggest"))}
                  className={`w-full px-3 py-2 text-left ${highlight === suggestions.length ? "bg-olive/15" : ""}`}
                >
                  <span className="block text-sm font-semibold text-olive">Suggest “{draft.trim()}”</span>
                  <span className="block text-xs text-muted">Not in the house? An admin can add it.</span>
                </button>
              </li>
            </ul>
          ) : null}
        </div>
        <button type="submit" className="h-11 rounded-xl bg-olive px-3 text-sm font-semibold text-white">
          {suggestions.length ? "Add" : "Suggest"}
        </button>
      </form>
      {note ? <p className="mt-2 text-sm text-olive">{note}</p> : null}

      {!recipes.length ? (
        <p className="mt-6 text-sm text-muted">Nothing cooked yet from the family that's here. Search a recipe you have cooked and add it.</p>
      ) : !all && !category ? (
        <div className="mt-5 grid grid-cols-2 gap-2">
          {categories.map(([name, { count, sample }]) => (
            <button
              key={name}
              type="button"
              onClick={() => setCategory(name)}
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
      ) : (
        <CookedRows
          shown={shown}
          all={all}
          dragId={dragId}
          want={want}
          canMark={canMark}
          onOpen={setDetail}
          onRate={(id, stars) => void rateRecipe(id, stars).catch((err) => setError(err instanceof Error ? err.message : "Could not save stars"))}
          onToggleWant={(id) => void toggleWant(id).catch((err) => setError(err instanceof Error ? err.message : "Could not update"))}
          onRemove={(id) => void removeRecipe(id).catch((err) => setError(err instanceof Error ? err.message : "Could not remove"))}
          onHandlePointerDown={onHandlePointerDown}
          onHandlePointerMove={onHandlePointerMove}
          onHandlePointerUp={onHandlePointerUp}
          onHandlePointerCancel={() => {
            dragIdRef.current = null;
            setDragId(null);
            void load();
          }}
        />
      )}
      {error ? <p className="mt-4 text-sm text-pass">{error}</p> : null}
    </main>
    {idea ? (
      <main className="mx-auto max-w-lg px-4 pb-10 pt-6">
        <RecipeReadout
          recipe={idea.recipe}
          match={idea.match}
          interested={want.has(idea.recipe.id)}
          onBack={() => {
            setIdea(null);
            void load();
          }}
          onToggle={canMark ? () => void toggleWant(idea.recipe.id).catch((err) => setError(err instanceof Error ? err.message : "Could not update")) : undefined}
          onRecipeChange={(next) => setIdea((cur) => (cur ? { ...cur, recipe: next } : cur))}
        />
        {error ? <p className="mt-4 text-sm text-pass">{error}</p> : null}
      </main>
    ) : open ? (
      <main className="mx-auto max-w-lg px-4 pb-10 pt-6">
        <RecipeReadout
          recipe={open}
          match={{
            have: [],
            missing: open.missing || [],
            canMake: !(open.missing || []).length,
            cookCost: open.cookCost,
            shopCost: open.shopCost,
            bring: open.bring,
          }}
          interested={want.has(open.id)}
          onBack={() => setDetail(null)}
          onToggle={canMark ? () => void toggleWant(open.id).catch((err) => setError(err instanceof Error ? err.message : "Could not update")) : undefined}
          onRecipeChange={(next) => {
            const cur = listRef.current.find((row) => row.id === next.id);
            setDetail(cur ? { ...cur, ...next } : { ...open, ...next });
            void load();
          }}
          onPantryChange={(next) => {
            applyMuseum({
              recipes: listRef.current.map((row) =>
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
