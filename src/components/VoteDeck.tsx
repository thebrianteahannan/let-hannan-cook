"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { FeedBar } from "@/components/FeedBar";
import { FoodCard } from "@/components/FoodCard";
import { PageLoading } from "@/components/PageLoading";
import { SwipeDeck } from "@/components/SwipeDeck";
import { VoteModeBar } from "@/components/VoteModeBar";
import { DRINK_CATEGORIES } from "@/lib/drink-catalog";
import { DESSERT_CATEGORIES } from "@/lib/dessert-catalog";
import { SAUCE_CATEGORIES } from "@/lib/sauce-catalog";
import { SNACK_CATEGORIES } from "@/lib/snack-catalog";
import type { FoodItem, RecipeCard } from "@/lib/types";
import { loadVoteHome, readVoteCache, watchVoteCache } from "@/lib/vote-cache";
import { isVoteMode, type VoteMode } from "@/lib/vote-mode-info";

const AISLES = ["All", "produce", "dairy", "meat", "pantry", "spices", "other"];
type VoteKind = "recipes" | "foods" | "snacks" | "cuisines" | "drinks" | "desserts" | "sauces";

export function VoteDeck() {
  const router = useRouter();
  const cached = useSyncExternalStore(watchVoteCache, readVoteCache, () => null);
  const [kind, setKind] = useState<VoteKind>("recipes");
  const [feed, setFeed] = useState("All");
  const [aisle, setAisle] = useState("All");
  const [snackCat, setSnackCat] = useState("All");
  const [drinkCat, setDrinkCat] = useState("All");
  const [recipes, setRecipes] = useState<RecipeCard[] | null>(null);
  const [foods, setFoods] = useState<FoodItem[] | null>(null);
  const [snacks, setSnacks] = useState<FoodItem[] | null>(null);
  const [cuisines, setCuisines] = useState<FoodItem[] | null>(null);
  const [drinks, setDrinks] = useState<FoodItem[] | null>(null);
  const [desserts, setDesserts] = useState<FoodItem[] | null>(null);
  const [sauces, setSauces] = useState<FoodItem[] | null>(null);
  const [dessertCat, setDessertCat] = useState("All");
  const [sauceCat, setSauceCat] = useState("All");
  const [pickedMode, setMode] = useState<VoteMode | null>(null);
  const mode = pickedMode ?? cached?.mode ?? "all";
  const [modeCounts, setModeCounts] = useState(cached?.counts ?? { available: 0, cooking: 0, cooked: 0 });
  const [poolSize, setPoolSize] = useState<number | null>(cached?.pool ?? null);
  const shown = recipes ?? (cached && cached.feed === feed && cached.mode === mode ? cached.recipes : null);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  function applyMode(data: { mode?: string; counts?: { available: number; cooking: number; cooked: number } }, current?: VoteMode) {
    if (data.mode && isVoteMode(data.mode)) {
      if (current && current !== data.mode) setRecipes(null);
      setMode(data.mode);
      if (data.mode !== "all") setKind("recipes");
    }
    if (data.counts) setModeCounts(data.counts);
  }

  const loadRecipes = useCallback(async () => {
    const result = await loadVoteHome(feed, pickedMode ?? readVoteCache()?.mode);
    if (result === "unauthorized") {
      router.replace("/");
      return;
    }
    if (!result) return;
    setRecipes(result.recipes);
    setPoolSize(result.pool);
    setModeCounts(result.counts);
  }, [feed, pickedMode, router]);

  const loadFoods = useCallback(async () => {
    const res = await fetch(`/api/foods/deck?aisle=${encodeURIComponent(aisle)}`);
    if (res.status === 401) {
      router.replace("/");
      return;
    }
    const data = await res.json();
    setFoods(data.foods || []);
  }, [aisle, router]);

  const loadCuisines = useCallback(async () => {
    const res = await fetch("/api/categories/deck");
    if (res.status === 401) {
      router.replace("/");
      return;
    }
    const data = await res.json();
    setCuisines(data.categories || []);
  }, [router]);

  const loadDrinks = useCallback(async () => {
    const res = await fetch(`/api/drinks/deck?category=${encodeURIComponent(drinkCat)}`);
    if (res.status === 401) {
      router.replace("/");
      return;
    }
    const data = await res.json();
    setDrinks(data.drinks || []);
  }, [drinkCat, router]);

  const loadSnacks = useCallback(async () => {
    const res = await fetch(`/api/snacks/deck?category=${encodeURIComponent(snackCat)}`);
    if (res.status === 401) {
      router.replace("/");
      return;
    }
    const data = await res.json();
    setSnacks(data.snacks || []);
  }, [snackCat, router]);

  const loadDesserts = useCallback(async () => {
    const res = await fetch(`/api/desserts/deck?category=${encodeURIComponent(dessertCat)}`);
    if (res.status === 401) {
      router.replace("/");
      return;
    }
    const data = await res.json();
    setDesserts(data.desserts || []);
  }, [dessertCat, router]);

  const loadSauces = useCallback(async () => {
    const res = await fetch(`/api/sauces/deck?category=${encodeURIComponent(sauceCat)}`);
    if (res.status === 401) {
      router.replace("/");
      return;
    }
    const data = await res.json();
    setSauces(data.sauces || []);
  }, [sauceCat, router]);

  useEffect(() => {
    let alive = true;
    function pull() {
      void fetch("/api/vote-mode")
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (alive && data) applyMode(data, modeRef.current);
        });
    }
    pull();
    const t = window.setInterval(pull, 12000);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, []);

  async function pickMode(next: VoteMode) {
    if (next !== mode) setRecipes(null);
    const res = await fetch("/api/vote-mode", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: next }),
    });
    const data = await res.json();
    if (res.ok) applyMode(data, mode);
  }

  useEffect(() => {
    if (mode !== "all" || kind === "recipes") void loadRecipes();
    else if (kind === "foods") void loadFoods();
    else if (kind === "snacks") void loadSnacks();
    else if (kind === "cuisines") void loadCuisines();
    else if (kind === "desserts") void loadDesserts();
    else if (kind === "sauces") void loadSauces();
    else void loadDrinks();
  }, [kind, mode, loadRecipes, loadFoods, loadSnacks, loadCuisines, loadDrinks, loadDesserts, loadSauces]);

  const focused = mode !== "all";
  const ready =
    focused || kind === "recipes"
      ? shown
      : kind === "foods"
        ? foods
        : kind === "snacks"
          ? snacks
          : kind === "cuisines"
            ? cuisines
            : kind === "desserts"
              ? desserts
              : kind === "sauces"
                ? sauces
                : drinks;
  if (!ready) {
    return <PageLoading page="vote" />;
  }

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-lg flex-1 flex-col">
      <div className="md:pointer-events-none md:fixed md:left-1/2 md:top-[calc(0.5rem+env(safe-area-inset-top,0px))] md:z-40 md:flex md:h-10 md:w-[min(32rem,calc(100vw-14rem))] md:-translate-x-1/2 md:items-center">
        <VoteModeBar
          mode={mode}
          counts={modeCounts}
          onMode={(next) => void pickMode(next)}
          className="md:pointer-events-auto md:mb-0"
          blurbClassName="md:hidden"
        />
      </div>
      {focused ? null : (
      <div className="mb-2 grid grid-cols-4 gap-1 rounded-xl border border-rule bg-card p-1">
        <button
          type="button"
          onClick={() => setKind("recipes")}
          className={`h-9 rounded-lg text-[11px] font-semibold sm:text-sm ${kind === "recipes" ? "bg-terracotta text-white" : "text-muted"}`}
        >
          Recipes
        </button>
        <button
          type="button"
          onClick={() => setKind("foods")}
          className={`h-9 rounded-lg text-[11px] font-semibold sm:text-sm ${kind === "foods" ? "bg-olive text-white" : "text-muted"}`}
        >
          Foods
        </button>
        <button
          type="button"
          onClick={() => setKind("snacks")}
          className={`h-9 rounded-lg text-[11px] font-semibold sm:text-sm ${kind === "snacks" ? "bg-gold text-[#2A241F]" : "text-muted"}`}
        >
          Snacks
        </button>
        <button
          type="button"
          onClick={() => setKind("cuisines")}
          className={`h-9 rounded-lg text-[11px] font-semibold sm:text-sm ${kind === "cuisines" ? "bg-ink text-white" : "text-muted"}`}
        >
          Cuisine
        </button>
        <button
          type="button"
          onClick={() => setKind("drinks")}
          className={`h-9 rounded-lg text-[11px] font-semibold sm:text-sm ${kind === "drinks" ? "bg-[#C47B2A] text-white" : "text-muted"}`}
        >
          Drinks
        </button>
        <button
          type="button"
          onClick={() => setKind("desserts")}
          className={`h-9 rounded-lg text-[11px] font-semibold sm:text-sm ${kind === "desserts" ? "bg-[#A45D6A] text-white" : "text-muted"}`}
        >
          Desserts
        </button>
        <button
          type="button"
          onClick={() => setKind("sauces")}
          className={`h-9 rounded-lg text-[11px] font-semibold sm:text-sm ${kind === "sauces" ? "bg-[#9A4A32] text-white" : "text-muted"}`}
        >
          Sauces
        </button>
      </div>
      )}
      {focused || kind === "recipes" ? (
        <>
          {focused ? null : <FeedBar feed={feed} onFeed={setFeed} onImported={() => void loadRecipes()} />}
          <div className="min-h-0 flex-1">
            <SwipeDeck
              key={`recipes-${mode}-${feed}`}
              initial={shown || []}
              voteBody={focused ? (item, direction) => ({ recipeId: item.id, direction, mode }) : undefined}
              undoUrl={focused ? `/api/swipe/undo?mode=${mode}` : "/api/swipe/undo"}
              reload={async () => {
                const result = await loadVoteHome(feed, pickedMode ?? undefined, true);
                if (!result || result === "unauthorized") return [];
                return result.recipes;
              }}
              emptyTitle={
                poolSize === 0 && mode === "available"
                  ? "Nothing on Ideas to vote on. Update the pantry first."
                  : poolSize === 0 && mode === "cooking"
                    ? "Nothing on the menu yet. A house admin adds with Menu+, then moves it to On the menu."
                    : poolSize === 0 && mode === "cooked"
                      ? "Nothing cooked yet. Add dinners on Cooked first."
                      : mode === "available"
                        ? "You're caught up on Ideas."
                        : mode === "cooking"
                          ? "You're caught up on Menu."
                          : mode === "cooked"
                            ? "You're caught up on Cooked."
                            : "You're caught up for this week."
              }
              emptyHref={focused ? `/board?kind=recipes&mode=${mode}` : "/board"}
              emptyLink="See how the house voted"
            />
          </div>
        </>
      ) : kind === "foods" ? (
        <>
          <div className="chip-row mb-2 flex gap-2 overflow-x-auto pb-1">
            {AISLES.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setAisle(name)}
                className={`h-8 shrink-0 rounded-full px-3 text-xs font-semibold capitalize ${
                  aisle === name ? "bg-olive text-white" : "bg-card text-muted"
                }`}
              >
                {name}
              </button>
            ))}
          </div>
          <p className="mb-2 text-sm text-muted">Swipe foods you like or pass. The leaderboards keep score.</p>
          <div className="min-h-0 flex-1">
            <SwipeDeck
              key={`foods-${aisle}`}
              initial={foods || []}
              renderCard={(item) => <FoodCard food={item} />}
              voteUrl="/api/foods/swipe"
              voteBody={(item, direction) => ({ ingredientId: item.id, direction })}
              undoUrl="/api/foods/swipe/undo"
              reload={async () => {
                const res = await fetch(`/api/foods/deck?aisle=${encodeURIComponent(aisle)}`);
                const data = await res.json();
                return (data.foods || []) as FoodItem[];
              }}
              emptyTitle="You're caught up on foods."
              emptyHref="/board?kind=foods"
              emptyLink="See who likes what"
              dragClass="food-drag"
            />
          </div>
        </>
      ) : kind === "snacks" ? (
        <>
          <div className="chip-row mb-2 flex gap-2 overflow-x-auto pb-1">
            {SNACK_CATEGORIES.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setSnackCat(name)}
                className={`h-8 shrink-0 rounded-full px-3 text-xs font-semibold capitalize ${
                  snackCat === name ? "bg-gold text-[#2A241F]" : "bg-card text-muted"
                }`}
              >
                {name}
              </button>
            ))}
          </div>
          <p className="mb-2 text-sm text-muted">Swipe snacks you like or pass. The leaderboards keep score.</p>
          <div className="min-h-0 flex-1">
            <SwipeDeck
              key={`snacks-${snackCat}`}
              initial={snacks || []}
              renderCard={(item) => <FoodCard food={item} prompt="Do you like this snack?" resolveUrl="/api/snacks/image" />}
              voteUrl="/api/snacks/swipe"
              voteBody={(item, direction) => ({ snackId: item.id, direction })}
              undoUrl="/api/snacks/swipe/undo"
              reload={async () => {
                const res = await fetch(`/api/snacks/deck?category=${encodeURIComponent(snackCat)}`);
                const data = await res.json();
                return (data.snacks || []) as FoodItem[];
              }}
              emptyTitle="You're caught up on snacks."
              emptyHref="/board?kind=snacks"
              emptyLink="See who likes what"
              dragClass="food-drag"
            />
          </div>
        </>
      ) : kind === "cuisines" ? (
        <>
          <p className="mb-2 text-sm text-muted">Swipe cuisines you like or pass. The leaderboards keep score.</p>
          <div className="min-h-0 flex-1">
            <SwipeDeck
              key="cuisines"
              initial={cuisines || []}
              renderCard={(item) => <FoodCard food={item} prompt="Do you like this kind of cooking?" resolveUrl="/api/categories/image" />}
              voteUrl="/api/categories/swipe"
              voteBody={(item, direction) => ({ categoryId: item.id, direction })}
              undoUrl="/api/categories/swipe/undo"
              reload={async () => {
                const res = await fetch("/api/categories/deck");
                const data = await res.json();
                return (data.categories || []) as FoodItem[];
              }}
              emptyTitle="You're caught up on cuisines."
              emptyHref="/board?kind=cuisines"
              emptyLink="See who likes what"
              dragClass="food-drag"
            />
          </div>
        </>
      ) : kind === "drinks" ? (
        <>
          <div className="chip-row mb-2 flex gap-2 overflow-x-auto pb-1">
            {DRINK_CATEGORIES.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setDrinkCat(name)}
                className={`h-8 shrink-0 rounded-full px-3 text-xs font-semibold capitalize ${
                  drinkCat === name ? "bg-[#C47B2A] text-white" : "bg-card text-muted"
                }`}
              >
                {name}
              </button>
            ))}
          </div>
          <p className="mb-2 text-sm text-muted">Swipe drinks you like or pass. No alcohol in this deck.</p>
          <div className="min-h-0 flex-1">
            <SwipeDeck
              key={`drinks-${drinkCat}`}
              initial={drinks || []}
              renderCard={(item) => <FoodCard food={item} prompt="Do you like this drink?" resolveUrl="/api/drinks/image" />}
              voteUrl="/api/drinks/swipe"
              voteBody={(item, direction) => ({ drinkId: item.id, direction })}
              undoUrl="/api/drinks/swipe/undo"
              reload={async () => {
                const res = await fetch(`/api/drinks/deck?category=${encodeURIComponent(drinkCat)}`);
                const data = await res.json();
                return (data.drinks || []) as FoodItem[];
              }}
              emptyTitle="You're caught up on drinks."
              emptyHref="/board?kind=drinks"
              emptyLink="See who likes what"
              dragClass="food-drag"
            />
          </div>
        </>
      ) : kind === "sauces" ? (
        <>
          <div className="chip-row mb-2 flex gap-2 overflow-x-auto pb-1">
            {SAUCE_CATEGORIES.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setSauceCat(name)}
                className={`h-8 shrink-0 rounded-full px-3 text-xs font-semibold capitalize ${
                  sauceCat === name ? "bg-[#9A4A32] text-white" : "bg-card text-muted"
                }`}
              >
                {name}
              </button>
            ))}
          </div>
          <p className="mb-2 text-sm text-muted">Swipe sauces you like or pass. The leaderboards keep score.</p>
          <div className="min-h-0 flex-1">
            <SwipeDeck
              key={`sauces-${sauceCat}`}
              initial={sauces || []}
              renderCard={(item) => <FoodCard food={item} prompt="Do you like this sauce?" resolveUrl="/api/sauces/image" />}
              voteUrl="/api/sauces/swipe"
              voteBody={(item, direction) => ({ sauceId: item.id, direction })}
              undoUrl="/api/sauces/swipe/undo"
              reload={async () => {
                const res = await fetch(`/api/sauces/deck?category=${encodeURIComponent(sauceCat)}`);
                const data = await res.json();
                return (data.sauces || []) as FoodItem[];
              }}
              emptyTitle="You're caught up on sauces."
              emptyHref="/board?kind=sauces"
              emptyLink="See who likes what"
              dragClass="food-drag"
            />
          </div>
        </>
      ) : (
        <>
          <div className="chip-row mb-2 flex gap-2 overflow-x-auto pb-1">
            {DESSERT_CATEGORIES.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setDessertCat(name)}
                className={`h-8 shrink-0 rounded-full px-3 text-xs font-semibold capitalize ${
                  dessertCat === name ? "bg-[#A45D6A] text-white" : "bg-card text-muted"
                }`}
              >
                {name}
              </button>
            ))}
          </div>
          <p className="mb-2 text-sm text-muted">Swipe desserts you like or pass. The leaderboards keep score.</p>
          <div className="min-h-0 flex-1">
            <SwipeDeck
              key={`desserts-${dessertCat}`}
              initial={desserts || []}
              renderCard={(item) => <FoodCard food={item} prompt="Do you like this dessert?" resolveUrl="/api/desserts/image" />}
              voteUrl="/api/desserts/swipe"
              voteBody={(item, direction) => ({ dessertId: item.id, direction })}
              undoUrl="/api/desserts/swipe/undo"
              reload={async () => {
                const res = await fetch(`/api/desserts/deck?category=${encodeURIComponent(dessertCat)}`);
                const data = await res.json();
                return (data.desserts || []) as FoodItem[];
              }}
              emptyTitle="You're caught up on desserts."
              emptyHref="/board?kind=desserts"
              emptyLink="See who likes what"
              dragClass="food-drag"
            />
          </div>
        </>
      )}
    </div>
  );
}
