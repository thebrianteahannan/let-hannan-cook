import type { InterestedEntry } from "@/lib/types";

const KEY = "lhc-cooking-v5";
const listeners = new Set<() => void>();
let snapshot: InterestedEntry[] | null | undefined;
let loadedAt = 0;

function asList(raw: unknown): InterestedEntry[] | null {
  if (!Array.isArray(raw)) return null;
  if (!raw.every((row) => row && typeof row === "object" && typeof (row as InterestedEntry).id === "number" && typeof (row as InterestedEntry).title === "string")) {
    return null;
  }
  return raw.map((row) => {
    const item = row as InterestedEntry;
    return { ...item, missing: item.missing || [], ingredients: item.ingredients || [], onMenu: Boolean(item.onMenu) };
  });
}

export function readCookingCache(): InterestedEntry[] | null {
  if (typeof window === "undefined") return null;
  if (snapshot !== undefined) return snapshot;
  try {
    snapshot = asList(JSON.parse(localStorage.getItem(KEY) || "null"));
  } catch {
    snapshot = null;
  }
  return snapshot;
}

export function writeCookingCache(recipes: InterestedEntry[]) {
  snapshot = recipes;
  loadedAt = Date.now();
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(KEY, JSON.stringify(recipes));
    } catch {
      /* quota */
    }
  }
  listeners.forEach((fn) => fn());
}

export function cookingCacheTime() {
  return loadedAt;
}

export function watchCookingCache(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  return () => {
    listeners.delete(onStoreChange);
  };
}
