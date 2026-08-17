import type { RecipePick } from "@/lib/recipes-cache";

export type RecipeGroup = "cuisine" | "protein" | "time" | "ready" | "cost";

export const RECIPE_GROUPS: { id: RecipeGroup; label: string }[] = [
  { id: "cuisine", label: "Cuisine" },
  { id: "protein", label: "Protein" },
  { id: "time", label: "Time" },
  { id: "ready", label: "Ready" },
  { id: "cost", label: "Cost" },
];

const TIME_KEYS = ["up to 20 min", "about 30 min", "about 45 min", "an hour or more"] as const;
const READY_KEYS = ["ready now", "close", "need a shop"] as const;
const COST_KEYS = ["under $10", "$10 to $20", "$20 or more"] as const;

function timeKey(min: number) {
  if (min <= 20) return TIME_KEYS[0];
  if (min <= 35) return TIME_KEYS[1];
  if (min <= 50) return TIME_KEYS[2];
  return TIME_KEYS[3];
}

function readyKey(missing: number) {
  if (missing <= 0) return READY_KEYS[0];
  if (missing <= 2) return READY_KEYS[1];
  return READY_KEYS[2];
}

function costKey(cook: number) {
  if (cook < 10) return COST_KEYS[0];
  if (cook < 20) return COST_KEYS[1];
  return COST_KEYS[2];
}

export function recipeReadyOrClose(row: RecipePick) {
  return (row.missing || []).length <= 2;
}

export function recipeGroupKey(row: RecipePick, group: RecipeGroup) {
  if (group === "protein") return (row.protein || "").trim() || "other";
  if (group === "time") return timeKey(row.cookTimeMin || 0);
  if (group === "ready") return readyKey((row.missing || []).length);
  if (group === "cost") return costKey(row.cookCost || 0);
  return (row.cuisine || "").trim() || "other";
}

function rankOf(keys: readonly string[], key: string) {
  const i = keys.indexOf(key);
  return i === -1 ? keys.length : i;
}

export function recipeGroupRank(group: RecipeGroup, key: string) {
  if (group === "time") return rankOf(TIME_KEYS, key);
  if (group === "ready") return rankOf(READY_KEYS, key);
  if (group === "cost") return rankOf(COST_KEYS, key);
  return 0;
}

export function groupRecipePicks(rows: RecipePick[], group: RecipeGroup) {
  const groups = new Map<string, { count: number; sample: RecipePick }>();
  for (const row of rows) {
    const key = recipeGroupKey(row, group);
    const cur = groups.get(key);
    if (!cur) groups.set(key, { count: 1, sample: row });
    else cur.count += 1;
  }
  return [...groups.entries()].sort(
    (a, b) => recipeGroupRank(group, a[0]) - recipeGroupRank(group, b[0]) || a[0].localeCompare(b[0]),
  );
}
