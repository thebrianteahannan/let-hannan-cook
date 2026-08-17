import type { PantrySnap } from "@/components/PantrySnapshots";

export type PantryHome = {
  guestId: number | null;
  catalog: string[];
  spiceCatalog: string[];
  gardenCatalog: string[];
  fridge: PantrySnap[];
  pantry: PantrySnap[];
  spices: PantrySnap[];
  garden: PantrySnap[];
};

const KEY = "lhc-pantry";
const listeners = new Set<() => void>();
let snapshot: PantryHome | null | undefined;
let inflight: Promise<PantryHome | "unauthorized" | null> | null = null;
let loadSeq = 0;
let prefetched = false;
let loadedAt = 0;
const FRESH_MS = 60_000;

export function mineOnlyPantry(home: PantryHome, guestId: number): PantryHome {
  const keep = (rows: PantrySnap[]) => rows.filter((snap) => snap.ownerId === guestId);
  return { ...home, fridge: keep(home.fridge), pantry: keep(home.pantry), spices: keep(home.spices), garden: keep(home.garden) };
}

function asSnaps(raw: unknown): PantrySnap[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((row) => row && typeof row === "object" && typeof (row as PantrySnap).id === "number") as PantrySnap[];
}

function asNames(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((name): name is string => typeof name === "string");
}

export function asPantryHome(raw: unknown): PantryHome | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  return {
    guestId: typeof row.guestId === "number" ? row.guestId : null,
    catalog: asNames(row.catalog),
    spiceCatalog: asNames(row.spiceCatalog),
    gardenCatalog: asNames(row.gardenCatalog),
    fridge: asSnaps(row.fridge),
    pantry: asSnaps(row.pantry),
    spices: asSnaps(row.spices),
    garden: asSnaps(row.garden),
  };
}

export function readPantryCache(): PantryHome | null {
  if (typeof window === "undefined") return null;
  if (snapshot !== undefined) return snapshot;
  try {
    snapshot = asPantryHome(JSON.parse(localStorage.getItem(KEY) || "null"));
    if (snapshot && !loadedAt) loadedAt = Date.now();
  } catch {
    snapshot = null;
  }
  return snapshot;
}

export function writePantryCache(home: PantryHome) {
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

export function pantryCacheTime() {
  return loadedAt;
}

export function watchPantryCache(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  return () => {
    listeners.delete(onStoreChange);
  };
}

export function loadPantryHome(force = false) {
  const cached = readPantryCache();
  if (!force && cached && loadedAt && Date.now() - loadedAt < FRESH_MS) return Promise.resolve(cached);
  if (!force && inflight) return inflight;
  const seq = ++loadSeq;
  const req = fetch("/api/pantry/home")
    .then(async (res) => {
      if (res.status === 401) return "unauthorized" as const;
      if (!res.ok) return readPantryCache();
      const home = asPantryHome(await res.json());
      if (seq !== loadSeq) return readPantryCache();
      if (home) writePantryCache(home);
      return home;
    })
    .catch(() => readPantryCache())
    .finally(() => {
      if (inflight === req) inflight = null;
    });
  inflight = req;
  return req;
}

export function prefetchPantry() {
  if (typeof window === "undefined" || prefetched) return;
  prefetched = true;
  if (readPantryCache()) return;
  void loadPantryHome();
}
