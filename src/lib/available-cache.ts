import type { PantryRecipe } from "@/components/AvailableRecipes";
import { decodeHtml } from "@/lib/format";
import { pantryCacheTime } from "@/lib/pantry-cache";

export type AvailableHome = {
  meals: PantryRecipe[];
  desserts: PantryRecipe[];
  sauces: PantryRecipe[];
  interestedIds: number[];
  canMark: boolean;
  foodUpdatedAt: string | null;
  pairing: boolean;
};

const KEY = "lhc-available-v5";
const listeners = new Set<() => void>();
let snapshot: AvailableHome | null | undefined;
let inflight: Promise<AvailableHome | "unauthorized" | null> | null = null;
let loadSeq = 0;
let prefetched = false;
let loadedAt = 0;
const FRESH_MS = 60_000;

function asRecipes(raw: unknown): PantryRecipe[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((row) => row && typeof row === "object" && typeof (row as PantryRecipe).id === "number")
    .map((row) => {
      const item = row as PantryRecipe;
      return { ...item, title: decodeHtml(item.title), eatHint: item.eatHint ? decodeHtml(item.eatHint) : item.eatHint, paired: Boolean(item.paired) };
    });
}

function asIds(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((id): id is number => typeof id === "number");
}

export function asAvailableHome(raw: unknown): AvailableHome | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  return {
    meals: asRecipes(row.meals),
    desserts: asRecipes(row.desserts),
    sauces: asRecipes(row.sauces),
    interestedIds: asIds(row.interestedIds),
    canMark: Boolean(row.canMark),
    foodUpdatedAt: typeof row.foodUpdatedAt === "string" ? row.foodUpdatedAt : null,
    pairing: Boolean(row.pairing),
  };
}

export function readAvailableCache(): AvailableHome | null {
  if (typeof window === "undefined") return null;
  if (snapshot !== undefined) return snapshot;
  try {
    snapshot = asAvailableHome(JSON.parse(localStorage.getItem(KEY) || "null"));
    if (snapshot && !loadedAt) loadedAt = Date.now();
  } catch {
    snapshot = null;
  }
  return snapshot;
}

export function writeAvailableCache(home: AvailableHome) {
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

export function availableCacheTime() {
  return loadedAt;
}

export function watchAvailableCache(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  return () => {
    listeners.delete(onStoreChange);
  };
}

export function loadAvailableHome(force = false) {
  const cached = readAvailableCache();
  const fresh = Boolean(loadedAt && Date.now() - loadedAt < FRESH_MS && loadedAt >= pantryCacheTime());
  if (!force && cached && fresh) return Promise.resolve(cached);
  if (!force && inflight) return inflight;
  const seq = ++loadSeq;
  const req = fetch("/api/pantry/available")
    .then(async (res) => {
      if (res.status === 401) return "unauthorized" as const;
      if (!res.ok) return readAvailableCache();
      const home = asAvailableHome(await res.json());
      if (seq !== loadSeq) return readAvailableCache();
      if (home) writeAvailableCache(home);
      return home;
    })
    .catch(() => readAvailableCache())
    .finally(() => {
      if (inflight === req) inflight = null;
    });
  inflight = req;
  return req;
}

export function prefetchAvailable() {
  if (typeof window === "undefined" || prefetched) return;
  if (readAvailableCache()) return;
  prefetched = true;
  void loadAvailableHome();
}
