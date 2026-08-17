import { pantryCacheTime } from "@/lib/pantry-cache";

export type RecipePick = {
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
  dishKind?: "meal" | "sauce" | "dessert";
};

export type RecipesHome = {
  recipes: RecipePick[];
  againIds: number[];
  interestedIds: number[];
  canMark: boolean;
};

const KEY = "lhc-recipes-v2";
const listeners = new Set<() => void>();
let snapshot: RecipesHome | null | undefined;
let inflight: Promise<RecipesHome | "unauthorized" | null> | null = null;
let prefetched = false;
let loadedAt = 0;
const FRESH_MS = 60_000;

function asPicks(raw: unknown): RecipePick[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((row) => row && typeof row === "object" && typeof (row as RecipePick).id === "number") as RecipePick[];
}

function asIds(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((id): id is number => typeof id === "number");
}

export function asRecipesHome(raw: unknown): RecipesHome | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  return {
    recipes: asPicks(row.recipes),
    againIds: asIds(row.againIds),
    interestedIds: asIds(row.interestedIds),
    canMark: Boolean(row.canMark),
  };
}

export function readRecipesCache(): RecipesHome | null {
  if (typeof window === "undefined") return null;
  if (snapshot !== undefined) return snapshot;
  try {
    snapshot = asRecipesHome(JSON.parse(localStorage.getItem(KEY) || "null"));
    if (snapshot && !loadedAt) loadedAt = Date.now();
  } catch {
    snapshot = null;
  }
  return snapshot;
}

export function writeRecipesCache(home: RecipesHome) {
  snapshot = home;
  loadedAt = Date.now();
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(KEY, JSON.stringify(home));
    } catch {
      /* quota */
    }
  }
  listeners.forEach((fn) => fn());
}

export function recipesCacheTime() {
  return loadedAt;
}

export function watchRecipesCache(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  return () => {
    listeners.delete(onStoreChange);
  };
}

export function loadRecipesHome(force = false) {
  const cached = readRecipesCache();
  const fresh = Boolean(loadedAt && Date.now() - loadedAt < FRESH_MS && loadedAt >= pantryCacheTime());
  if (!force && cached && fresh) return Promise.resolve(cached);
  if (!force && inflight) return inflight;
  inflight = fetch("/api/browse")
    .then(async (res) => {
      if (res.status === 401) return "unauthorized" as const;
      if (!res.ok) return readRecipesCache();
      const home = asRecipesHome(await res.json());
      if (home) writeRecipesCache(home);
      return home;
    })
    .catch(() => readRecipesCache())
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export function prefetchRecipes() {
  if (typeof window === "undefined" || prefetched) return;
  if (readRecipesCache()) return;
  prefetched = true;
  void loadRecipesHome();
}
