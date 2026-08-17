import { availableCacheTime } from "@/lib/available-cache";
import { cookingCacheTime } from "@/lib/cooking-cache";
import { recipesCacheTime } from "@/lib/recipes-cache";
import type { RecipeCard } from "@/lib/types";
import { isVoteMode, type VoteMode } from "@/lib/vote-mode-info";

export type VoteCounts = { available: number; cooking: number; cooked: number };

export type VoteHome = {
  mode: VoteMode;
  counts: VoteCounts;
  feed: string;
  recipes: RecipeCard[];
  pool: number | null;
};

const KEY = "lhc-vote";
const listeners = new Set<() => void>();
let snapshot: VoteHome | null | undefined;
let inflight: Promise<VoteHome | "unauthorized" | null> | null = null;
let inflightKey = "";
let prefetched = false;
let loadedAt = 0;
const FRESH_MS = 60_000;
const EMPTY_COUNTS: VoteCounts = { available: 0, cooking: 0, cooked: 0 };

function asCards(raw: unknown): RecipeCard[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((row) => row && typeof row === "object" && typeof (row as RecipeCard).id === "number") as RecipeCard[];
}

function asCounts(raw: unknown): VoteCounts {
  if (!raw || typeof raw !== "object") return { ...EMPTY_COUNTS };
  const row = raw as Record<string, unknown>;
  return {
    available: Number(row.available) || 0,
    cooking: Number(row.cooking) || 0,
    cooked: Number(row.cooked) || 0,
  };
}

export function asVoteHome(raw: unknown): VoteHome | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  if (!isVoteMode(String(row.mode || ""))) return null;
  return {
    mode: row.mode as VoteMode,
    counts: asCounts(row.counts),
    feed: typeof row.feed === "string" ? row.feed : "All",
    recipes: asCards(row.recipes),
    pool: typeof row.pool === "number" ? row.pool : null,
  };
}

export function readVoteCache(): VoteHome | null {
  if (typeof window === "undefined") return null;
  if (snapshot !== undefined) return snapshot;
  try {
    snapshot = asVoteHome(JSON.parse(localStorage.getItem(KEY) || "null"));
    if (snapshot && !loadedAt) loadedAt = Date.now();
  } catch {
    snapshot = null;
  }
  return snapshot;
}

export function writeVoteCache(home: VoteHome) {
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

export function dropVoteCard(id: number) {
  const home = readVoteCache();
  if (!home || !home.recipes.some((row) => row.id === id)) return;
  writeVoteCache({ ...home, recipes: home.recipes.filter((row) => row.id !== id) });
}

export function watchVoteCache(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  return () => {
    listeners.delete(onStoreChange);
  };
}

function isFresh(home: VoteHome) {
  if (!loadedAt || Date.now() - loadedAt >= FRESH_MS) return false;
  if (home.mode === "all") return true;
  return loadedAt >= availableCacheTime() && loadedAt >= cookingCacheTime() && loadedAt >= recipesCacheTime();
}

export function loadVoteHome(feed = "All", mode?: VoteMode, force = false) {
  const cached = readVoteCache();
  const known = mode ?? cached?.mode;
  if (!force && cached && known && cached.feed === feed && cached.mode === known && isFresh(cached)) {
    return Promise.resolve(cached);
  }
  const key = `${feed}|${mode ?? "auto"}`;
  if (inflight && inflightKey === key) return inflight;
  inflightKey = key;
  inflight = (async () => {
    let active: VoteMode = mode ?? cached?.mode ?? "all";
    let counts = cached?.counts ?? EMPTY_COUNTS;
    const deckP = fetch(`/api/deck?feed=${encodeURIComponent(feed)}&mode=${encodeURIComponent(active)}`);
    const modeP = mode ? Promise.resolve(null) : fetch("/api/vote-mode");
    const [deckRes, modeRes] = await Promise.all([deckP, modeP]);
    if (modeRes) {
      if (modeRes.status === 401) return "unauthorized" as const;
      if (modeRes.ok) {
        const info = await modeRes.json();
        const next = isVoteMode(String(info.mode || "")) ? info.mode : active;
        counts = asCounts(info.counts);
        if (next !== active) {
          active = next;
          const retry = await fetch(`/api/deck?feed=${encodeURIComponent(feed)}&mode=${encodeURIComponent(active)}`);
          if (retry.status === 401) return "unauthorized" as const;
          if (!retry.ok) return readVoteCache();
          const body = await retry.json();
          const home: VoteHome = {
            mode: isVoteMode(String(body.mode || "")) ? body.mode : active,
            counts,
            feed,
            recipes: asCards(body.recipes),
            pool: typeof body.pool === "number" ? body.pool : null,
          };
          writeVoteCache(home);
          return home;
        }
      }
    }
    if (deckRes.status === 401) return "unauthorized" as const;
    if (!deckRes.ok) return readVoteCache();
    const data = await deckRes.json();
    const home: VoteHome = {
      mode: isVoteMode(String(data.mode || "")) ? data.mode : active,
      counts,
      feed,
      recipes: asCards(data.recipes),
      pool: typeof data.pool === "number" ? data.pool : null,
    };
    writeVoteCache(home);
    return home;
  })()
    .catch(() => readVoteCache())
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export function prefetchVote() {
  if (typeof window === "undefined" || prefetched) return;
  prefetched = true;
  if (readVoteCache()) return;
  void loadVoteHome();
}
