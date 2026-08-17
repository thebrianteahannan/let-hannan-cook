import { recipeAllergyNow } from "@/lib/allergies";
import { getDb } from "@/lib/db";
import { houseEatScore } from "@/lib/eat-style";
import { presentEaters } from "@/lib/eat-style-store";
import { includedOwners } from "@/lib/household";
import { museumMineIds } from "@/lib/museum";
import { RECIPE_SELECT, type RecipeRow } from "@/lib/recipes";

export type SuggestSeed = {
  id: number;
  title: string;
  cuisine: string;
  protein: string;
  ingredientIds: number[];
  ingredientNames: string[];
  stars: number;
};

export type SuggestCandidate = {
  id: number;
  title: string;
  cuisine: string;
  protein: string;
  imageUrl: string;
  cookTimeMin: number;
  ingredientIds: number[];
  ingredientNames: string[];
};

export type CookedSuggestion = SuggestCandidate & {
  score: number;
  why: string;
};

const STAPLE = /^(salt|pepper|black pepper|white pepper|oil|olive oil|vegetable oil|canola oil|water|sugar|flour|all-purpose flour|butter)$/i;

function key(raw: string) {
  return raw.trim().toLowerCase();
}

function isReal(raw: string) {
  const k = key(raw);
  return Boolean(k) && k !== "other";
}

export function seedWeight(stars: number) {
  if (stars >= 5) return 1.5;
  if (stars >= 4) return 1.25;
  if (stars === 3) return 1;
  if (stars === 2) return 0.45;
  if (stars === 1) return 0.12;
  return 0.85;
}

function usefulIds(ids: number[], names: string[]) {
  const out: number[] = [];
  ids.forEach((id, i) => {
    if (!STAPLE.test((names[i] || "").trim())) out.push(id);
  });
  return [...new Set(out)];
}

function whyFor(row: SuggestCandidate, seeds: SuggestSeed[], cuisineScore: number, proteinScore: number, overlapNames: string[]) {
  const sameCuisine = seeds
    .filter((s) => isReal(row.cuisine) && key(s.cuisine) === key(row.cuisine))
    .sort((a, b) => b.stars - a.stars);
  if (cuisineScore >= proteinScore && cuisineScore > 0 && sameCuisine[0]) {
    return `More ${row.cuisine}, like ${sameCuisine[0].title}`;
  }
  const sameProtein = seeds
    .filter((s) => isReal(row.protein) && key(s.protein) === key(row.protein))
    .sort((a, b) => b.stars - a.stars);
  if (proteinScore > 0 && sameProtein[0]) {
    return `Another ${row.protein} dinner, like ${sameProtein[0].title}`;
  }
  if (overlapNames.length) {
    return `Uses ${overlapNames.slice(0, 3).join(", ")} like dishes you've cooked`;
  }
  return "Close to what you've already cooked";
}

export function scoreCookedSuggestions(
  seeds: SuggestSeed[],
  candidates: SuggestCandidate[],
  limit = 8,
  eaters: { eatStyle: string }[] = [],
): CookedSuggestion[] {
  if (!seeds.length) return [];
  const cooked = new Set(seeds.map((s) => s.id));
  const cuisineW = new Map<string, number>();
  const proteinW = new Map<string, number>();
  const ingW = new Map<number, number>();
  const ingName = new Map<number, string>();

  for (const seed of seeds) {
    const w = seedWeight(seed.stars);
    if (isReal(seed.cuisine)) {
      const c = key(seed.cuisine);
      cuisineW.set(c, (cuisineW.get(c) || 0) + w);
    }
    if (isReal(seed.protein)) {
      const p = key(seed.protein);
      proteinW.set(p, (proteinW.get(p) || 0) + w);
    }
    usefulIds(seed.ingredientIds, seed.ingredientNames).forEach((id, i) => {
      ingW.set(id, (ingW.get(id) || 0) + w);
      const name = seed.ingredientNames[seed.ingredientIds.indexOf(id)] || seed.ingredientNames[i];
      if (name) ingName.set(id, name);
    });
  }

  const scored = candidates
    .filter((row) => !cooked.has(row.id))
    .map((row) => {
      const cuisineScore = isReal(row.cuisine) ? cuisineW.get(key(row.cuisine)) || 0 : 0;
      const proteinScore = isReal(row.protein) ? proteinW.get(key(row.protein)) || 0 : 0;
      const overlapNames: string[] = [];
      let overlap = 0;
      for (const id of usefulIds(row.ingredientIds, row.ingredientNames)) {
        const w = ingW.get(id);
        if (!w) continue;
        overlap += w;
        const name = ingName.get(id);
        if (name && !overlapNames.includes(name)) overlapNames.push(name);
      }
      const bonus = houseEatScore(
        eaters.map((row) => row.eatStyle),
        { title: row.title, protein: row.protein, ingredients: row.ingredientNames },
      );
      const score = cuisineScore * 2 + proteinScore * 1.4 + overlap + bonus;
      return {
        ...row,
        score,
        why: whyFor(row, seeds, cuisineScore, proteinScore, overlapNames),
      };
    })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));

  const out: CookedSuggestion[] = [];
  const perCuisine = new Map<string, number>();
  for (const row of scored) {
    const c = key(row.cuisine) || "other";
    const n = perCuisine.get(c) || 0;
    if (n >= 3) continue;
    perCuisine.set(c, n + 1);
    out.push(row);
    if (out.length >= limit) return out;
  }
  for (const row of scored) {
    if (out.includes(row)) continue;
    out.push(row);
    if (out.length >= limit) break;
  }
  return out;
}

function cookedSeedIds(viewerId: number) {
  const mine = museumMineIds(viewerId);
  if (mine.length) return mine;
  const owners = includedOwners(viewerId).ids;
  if (!owners.length) return [];
  const placeholders = owners.map(() => "?").join(",");
  return (
    getDb()
      .prepare(`SELECT DISTINCT recipe_id AS id FROM museum_recipes WHERE guest_id IN (${placeholders})`)
      .all(...owners) as { id: number }[]
  ).map((row) => row.id);
}

function starsFor(viewerId: number, ids: number[]) {
  const map = new Map<number, number>();
  if (!ids.length) return map;
  const placeholders = ids.map(() => "?").join(",");
  const mine = getDb()
    .prepare(`SELECT recipe_id AS id, stars FROM cooked_ratings WHERE guest_id = ? AND recipe_id IN (${placeholders})`)
    .all(viewerId, ...ids) as { id: number; stars: number }[];
  for (const row of mine) map.set(row.id, row.stars);
  const missing = ids.filter((id) => !map.has(id));
  if (missing.length) {
    const holes = missing.map(() => "?").join(",");
    const avg = getDb()
      .prepare(`SELECT recipe_id AS id, AVG(stars) AS stars FROM cooked_ratings WHERE recipe_id IN (${holes}) GROUP BY recipe_id`)
      .all(...missing) as { id: number; stars: number }[];
    for (const row of avg) map.set(row.id, Math.round(row.stars));
  }
  return map;
}

function ingredientsByRecipe(ids: number[]) {
  const out = new Map<number, { ids: number[]; names: string[] }>();
  for (const id of ids) out.set(id, { ids: [], names: [] });
  if (!ids.length) return out;
  const rows = getDb()
    .prepare(
      `SELECT ri.recipe_id AS recipeId, i.id AS ingredientId, i.name
       FROM recipe_ingredients ri
       JOIN ingredients i ON i.id = ri.ingredient_id
       WHERE ri.recipe_id IN (${ids.map(() => "?").join(",")})`,
    )
    .all(...ids) as { recipeId: number; ingredientId: number; name: string }[];
  for (const row of rows) {
    const cur = out.get(row.recipeId) || { ids: [], names: [] };
    cur.ids.push(row.ingredientId);
    cur.names.push(row.name);
    out.set(row.recipeId, cur);
  }
  return out;
}

export function listCookedSuggestions(viewerId: number, limit = 8) {
  const seedIds = cookedSeedIds(viewerId);
  if (!seedIds.length) return { cooked: 0, suggestions: [] as CookedSuggestion[] };
  const rows = getDb().prepare(`SELECT ${RECIPE_SELECT} FROM recipes WHERE active = 1`).all() as RecipeRow[];
  const ings = ingredientsByRecipe(rows.map((row) => row.id));
  const stars = starsFor(viewerId, seedIds);
  const seedSet = new Set(seedIds);
  const seeds: SuggestSeed[] = [];
  const candidates: SuggestCandidate[] = [];
  for (const row of rows) {
    const bag = ings.get(row.id) || { ids: [], names: [] };
    if (seedSet.has(row.id)) {
      seeds.push({
        id: row.id,
        title: row.title,
        cuisine: row.cuisine,
        protein: row.protein,
        ingredientIds: bag.ids,
        ingredientNames: bag.names,
        stars: stars.get(row.id) || 0,
      });
      continue;
    }
    if (recipeAllergyNow(row.title, bag.names, viewerId)) continue;
    candidates.push({
      id: row.id,
      title: row.title,
      cuisine: row.cuisine,
      protein: row.protein,
      imageUrl: row.image_url || "",
      cookTimeMin: row.cook_time_min,
      ingredientIds: bag.ids,
      ingredientNames: bag.names,
    });
  }
  return { cooked: seeds.length, suggestions: scoreCookedSuggestions(seeds, candidates, limit, presentEaters(viewerId)) };
}
