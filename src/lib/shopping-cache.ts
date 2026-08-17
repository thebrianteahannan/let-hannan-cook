import { availableCacheTime } from "@/lib/available-cache";
import { cookingCacheTime } from "@/lib/cooking-cache";
import { recipesCacheTime } from "@/lib/recipes-cache";
import type { PaidHit } from "@/lib/shop-prices";
import type { ShopCatalogItem, ShopLine } from "@/lib/types";

export type HousePrice = { name: string; price: number };

export type ShoppingHome = {
  items: ShopLine[];
  catalog: ShopCatalogItem[];
  paid: PaidHit[];
  house: HousePrice[];
  canAdd: boolean;
};

const KEY = "lhc-shopping";
const listeners = new Set<() => void>();
let snapshot: ShoppingHome | null | undefined;
let inflight: Promise<ShoppingHome | "unauthorized" | null> | null = null;
let prefetched = false;
let loadedAt = 0;
const FRESH_MS = 60_000;

function asLines(raw: unknown): ShopLine[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((row) => row && typeof row === "object" && typeof (row as ShopLine).name === "string") as ShopLine[];
}

function asCatalog(raw: unknown): ShopCatalogItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((row) => row && typeof row === "object" && typeof (row as ShopCatalogItem).name === "string") as ShopCatalogItem[];
}

function asPaid(raw: unknown): PaidHit[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((row) => row && typeof row === "object" && typeof (row as PaidHit).name === "string" && typeof (row as PaidHit).price === "number") as PaidHit[];
}

function asHouse(raw: unknown): HousePrice[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((row) => row && typeof row === "object" && typeof (row as HousePrice).name === "string" && typeof (row as HousePrice).price === "number") as HousePrice[];
}

export function asShoppingHome(raw: unknown): ShoppingHome | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  return {
    items: asLines(row.items),
    catalog: asCatalog(row.catalog),
    paid: asPaid(row.paid),
    house: asHouse(row.house),
    canAdd: Boolean(row.canAdd),
  };
}

export function readShoppingCache(): ShoppingHome | null {
  if (typeof window === "undefined") return null;
  if (snapshot !== undefined) return snapshot;
  try {
    snapshot = asShoppingHome(JSON.parse(localStorage.getItem(KEY) || "null"));
    if (snapshot && !loadedAt) loadedAt = Date.now();
  } catch {
    snapshot = null;
  }
  return snapshot;
}

export function writeShoppingCache(home: ShoppingHome) {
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

export function shoppingCacheTime() {
  return loadedAt;
}

export function watchShoppingCache(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  return () => {
    listeners.delete(onStoreChange);
  };
}

export function loadShoppingHome(force = false) {
  const cached = readShoppingCache();
  const fresh = Boolean(
    loadedAt &&
      Date.now() - loadedAt < FRESH_MS &&
      loadedAt >= cookingCacheTime() &&
      loadedAt >= recipesCacheTime() &&
      loadedAt >= availableCacheTime(),
  );
  if (!force && cached && fresh) return Promise.resolve(cached);
  if (inflight) return inflight;
  inflight = fetch("/api/shopping")
    .then(async (res) => {
      if (res.status === 401) return "unauthorized" as const;
      if (!res.ok) return readShoppingCache();
      const home = asShoppingHome(await res.json());
      if (home) writeShoppingCache(home);
      return home;
    })
    .catch(() => readShoppingCache())
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export function prefetchShopping() {
  if (typeof window === "undefined" || prefetched) return;
  prefetched = true;
  if (readShoppingCache()) return;
  void loadShoppingHome();
}
