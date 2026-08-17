import type { CookedRow } from "@/components/CookedRows";

export type CookedPick = { id: number; title: string; cuisine: string; imageUrl: string; cookTimeMin: number };

export type CookedHome = {
  recipes: CookedRow[];
  catalog: CookedPick[];
  interestedIds: number[];
  canMark: boolean;
};

const KEY = "lhc-cooked";
const listeners = new Set<() => void>();
let snapshot: CookedHome | null | undefined;
let inflight: Promise<CookedHome | "unauthorized" | null> | null = null;
let prefetched = false;
let loadedAt = 0;
const FRESH_MS = 60_000;

function asRows(raw: unknown): CookedRow[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((row) => row && typeof row === "object" && typeof (row as CookedRow).id === "number") as CookedRow[];
}

function asPicks(raw: unknown): CookedPick[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((row) => row && typeof row === "object" && typeof (row as CookedPick).id === "number") as CookedPick[];
}

function asIds(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((id): id is number => typeof id === "number");
}

export function asCookedHome(raw: unknown): CookedHome | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  return {
    recipes: asRows(row.recipes),
    catalog: asPicks(row.catalog),
    interestedIds: asIds(row.interestedIds),
    canMark: Boolean(row.canMark),
  };
}

export function readCookedCache(): CookedHome | null {
  if (typeof window === "undefined") return null;
  if (snapshot !== undefined) return snapshot;
  try {
    snapshot = asCookedHome(JSON.parse(localStorage.getItem(KEY) || "null"));
    if (snapshot && !loadedAt) loadedAt = Date.now();
  } catch {
    snapshot = null;
  }
  return snapshot;
}

export function writeCookedCache(home: CookedHome) {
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

export function watchCookedCache(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  return () => {
    listeners.delete(onStoreChange);
  };
}

export function loadCookedHome(force = false) {
  const cached = readCookedCache();
  if (!force && cached && loadedAt && Date.now() - loadedAt < FRESH_MS) return Promise.resolve(cached);
  if (inflight) return inflight;
  inflight = fetch("/api/museum")
    .then(async (res) => {
      if (res.status === 401) return "unauthorized" as const;
      if (!res.ok) return readCookedCache();
      const home = asCookedHome(await res.json());
      if (home) writeCookedCache(home);
      return home;
    })
    .catch(() => readCookedCache())
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export function prefetchCooked() {
  if (typeof window === "undefined" || prefetched) return;
  prefetched = true;
  if (readCookedCache()) return;
  void loadCookedHome();
}
