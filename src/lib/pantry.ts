import { getDb } from "@/lib/db";
import type { DishKind } from "@/lib/dish-kind";
import { decodeHtml } from "@/lib/format";
import { eatFitHint, houseEatScore } from "@/lib/eat-style";
import { presentEaters } from "@/lib/eat-style-store";
import { ingredientsFor, ingredientsForMany, RECIPE_SELECT, type RecipeRow } from "@/lib/recipes";
import { listPaidPrices } from "@/lib/receipts";
import { ensureDessertRecipes } from "@/lib/dessert-recipes";
import { ensureHouseSauceRecipes } from "@/lib/sauce-recipes";
import { skipsByRecipe, listRecipeSkips } from "@/lib/recipe-skips";
import { pairingHelps } from "@/lib/pairing-ideas";
import { estimateRecipeMoney, moneyNameSkipped } from "@/lib/shop-prices";

const STAPLES = new Set(["salt", "pepper", "black pepper", "water", "ice"]);
const STOP = new Set(["the", "and", "fresh", "dried", "ground", "canned", "whole", "red", "white", "large", "small"]);
const WEAK = new Set(["rice", "oil", "sauce", "milk", "beans", "stock", "broth", "flour", "sugar", "cream"]);
const PROTEIN = new Set(["chicken", "beef", "pork", "turkey", "fish", "salmon", "tuna", "shrimp"]);
const DISH = new Set(["ramen", "soup", "sauce", "cracker", "crackers", "cereal", "chip", "chips", "noodle", "noodles", "stew", "broth", "stock", "seasoning", "mix", "flavor"]);

export function norm(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function tokens(s: string) {
  return norm(s)
    .split(" ")
    .filter((w) => w.length > 2 && !STOP.has(w));
}

function expand(word: string) {
  const out = new Set([word]);
  if (word.endsWith("ies") && word.length > 4) out.add(`${word.slice(0, -3)}y`);
  if (word.endsWith("oes") && word.length > 4) out.add(`${word.slice(0, -3)}o`);
  if (word.endsWith("es") && word.length > 3) out.add(word.slice(0, -2));
  if (word.endsWith("s") && !word.endsWith("ss")) out.add(word.slice(0, -1));
  out.add(`${word}s`);
  out.add(`${word}es`);
  return out;
}

function overlaps(a: string[], b: string[]) {
  const bx = new Set(b.flatMap((w) => [...expand(w)]));
  return a.filter((t) => [...expand(t)].some((v) => bx.has(v)));
}

export function namesMatch(a: string, b: string) {
  const na = norm(a);
  const nb = norm(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  const ta = tokens(a);
  const tb = tokens(b);
  const shared = overlaps(ta, tb);
  if (!shared.length) return false;
  const shorter = ta.length <= tb.length ? ta : tb;
  const longer = ta.length <= tb.length ? tb : ta;
  if (shared.length === 1 && ta.length !== tb.length) {
    const word = shared[0];
    if (WEAK.has(word)) return false;
    if (PROTEIN.has(word) && longer.some((t) => DISH.has(t))) return false;
  }
  return overlaps(shorter, longer).length === shorter.length;
}

function falseFriend(query: string, name: string) {
  const q = norm(query);
  const n = norm(name);
  if (/\bbutter\b/.test(q) && !/butter milk|buttermilk/.test(q)) {
    if (/(peanut|almond|cashew|sunflower|apple|cookie|bean|lettuce|butternut|butter milk|buttermilk)\b/.test(n)) return true;
  }
  if (/\bmilk\b/.test(q) && /(almond|oat|soy|coconut|cashew|rice milk)\b/.test(n)) return true;
  if (/\bapple\b/.test(q) && /\bpineapple\b/.test(n)) return true;
  if (/\bcorn\b/.test(q) && /\b(cornstarch|cornmeal|popcorn)\b/.test(n)) return true;
  return false;
}

export function similarNames(query: string, name: string) {
  if (!norm(query) || !norm(name) || falseFriend(query, name)) return false;
  if (namesMatch(query, name)) return true;
  const tq = tokens(query);
  const tn = tokens(name);
  if (tq.length !== 1 || !tn.length) return false;
  if (!overlaps(tq, tn).length) return false;
  if (PROTEIN.has(tq[0]) && tn.some((t) => DISH.has(t))) return false;
  return true;
}

export function dedupeItems(raw: string[]) {
  const out: string[] = [];
  for (const item of raw.map(norm).filter(Boolean)) {
    const i = out.findIndex((x) => namesMatch(x, item));
    if (i === -1) out.push(item);
    else if (item.length > out[i].length) out[i] = item;
  }
  return out;
}

const PRODUCT_RULES: { test: RegExp; add: string[] }[] = [
  { test: /peanut butter/, add: ["peanut butter"] },
  { test: /flour tortilla|tortilla/, add: ["flour tortillas"] },
  { test: /\bbuns\b|\bbread\b/, add: ["bread"] },
  { test: /shells and cheese|macaroni and cheese|mac and cheese/, add: ["pasta", "cheddar"] },
  { test: /stuffing/, add: ["stuffing mix"] },
  { test: /ramen|buldak/, add: ["ramen", "noodles"] },
  { test: /alfredo/, add: ["alfredo sauce"] },
  { test: /\bbanana/, add: ["banana"] },
  { test: /green bean/, add: ["green beans"] },
  { test: /goldfish|cheez.?it|\bcracker/, add: ["crackers"] },
  { test: /applesauce|apple sauce|gogo squeeze|apple pouch/, add: ["applesauce"] },
  { test: /popcorn/, add: ["popcorn"] },
  { test: /canned chicken|chicken breast/, add: ["chicken"] },
  { test: /spaghetti.?o/, add: ["pasta"] },
  { test: /olive oil|vegetable oil/, add: ["olive oil"] },
  { test: /pancake/, add: ["pancake mix", "flour"] },
  { test: /greek yogurt|\byogurt/, add: ["yogurt"] },
  { test: /\bjam\b|preserves|\bjelly\b/, add: ["jam"] },
  { test: /blueberr/, add: ["blueberries"] },
  { test: /hot sauce|redhot|sriracha/, add: ["hot sauce"] },
  { test: /soy sauce/, add: ["soy sauce"] },
  { test: /clementine|\boranges?\b/, add: ["orange"] },
  { test: /celery/, add: ["celery"] },
  { test: /shredded cheese|\bcheddar/, add: ["cheddar"] },
  { test: /\bmustard/, add: ["mustard"] },
  { test: /\bmilk\b/, add: ["milk"] },
  { test: /\beggs?\b/, add: ["eggs"] },
  { test: /\bbutter\b/, add: ["butter"] },
];

export function productIngredients(name: string) {
  const n = norm(name);
  const add: string[] = [];
  for (const rule of PRODUCT_RULES) {
    if (!rule.test.test(n)) continue;
    if (rule.add.includes("butter") && /peanut butter/.test(n)) continue;
    add.push(...rule.add);
  }
  return add;
}

export function expandPantryItems(items: string[], catalog: string[]) {
  const grown: string[] = [];
  for (const item of items) {
    grown.push(item, ...productIngredients(item));
  }
  return canonicalizeItems(grown, catalog);
}

export function canonicalizeItems(raw: string[], catalog: string[]) {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    const hit = catalog.find((c) => namesMatch(item, c)) || norm(item);
    if (!hit || seen.has(hit)) continue;
    seen.add(hit);
    out.push(hit);
  }
  return out;
}

let catalogNames: string[] = [];
let catalogAt = 0;

export function catalogIngredientNames() {
  if (catalogNames.length && Date.now() - catalogAt < 15_000) return catalogNames;
  catalogNames = (getDb().prepare("SELECT name FROM ingredients ORDER BY name").all() as { name: string }[]).map((r) => r.name);
  catalogAt = Date.now();
  return catalogNames;
}

export type PantryMatch = {
  id: number;
  title: string;
  imageUrl: string;
  cuisine: string;
  cookTimeMin: number;
  have: string[];
  missing: string[];
  cookCost: number;
  shopCost: number;
  coverage: number;
  canMake: boolean;
  eatHint?: string;
  paired?: boolean;
};

const prepMemo = new Map<string, { at: number; items: string[] }>();

export function preparedPantry(pantryItems: string[]) {
  const key = pantryItems.join("\n");
  const hit = prepMemo.get(key);
  if (hit && Date.now() - hit.at < 15_000) return hit.items;
  const items = expandPantryItems(pantryItems, catalogIngredientNames());
  if (prepMemo.size > 8) prepMemo.clear();
  prepMemo.set(key, { at: Date.now(), items });
  return items;
}

type PantryIndex = { exact: Set<string>; byToken: Map<string, string[]> };

function indexWords(name: string) {
  const words = new Set<string>();
  for (const t of tokens(name)) {
    for (const v of expand(t)) words.add(v);
  }
  return words;
}

function indexPantry(items: string[]): PantryIndex {
  const exact = new Set<string>();
  const byToken = new Map<string, string[]>();
  for (const item of items) {
    exact.add(norm(item));
    for (const t of indexWords(item)) {
      const list = byToken.get(t);
      if (list) list.push(item);
      else byToken.set(t, [item]);
    }
  }
  return { exact, byToken };
}

export function pantryIncludes(items: string[], name: string) {
  return pantryHas(indexPantry(items), name);
}

function pantryHas(index: PantryIndex, name: string) {
  const n = norm(name);
  if (!n) return false;
  if (index.exact.has(n)) return true;
  const seen = new Set<string>();
  for (const t of indexWords(name)) {
    for (const item of index.byToken.get(t) || []) {
      if (seen.has(item)) continue;
      seen.add(item);
      if (namesMatch(item, name)) return true;
    }
  }
  return false;
}

function gapsFor(ings: { name: string; optional: boolean }[], index: PantryIndex) {
  const have: string[] = [];
  const missing: string[] = [];
  for (const ing of ings.filter((i) => !i.optional && !STAPLES.has(norm(i.name)))) {
    if (pantryHas(index, ing.name)) have.push(ing.name);
    else missing.push(ing.name);
  }
  return { have, missing };
}

function withMoney(
  ings: { name: string; quantity: number; unit: string; aisle: string; optional: boolean }[],
  pantry: string[],
  skipped: string[] = [],
  index = indexPantry(pantry),
) {
  const gaps = gapsFor(ings, index);
  const shopNames = gaps.missing.filter((name) => !moneyNameSkipped(skipped, name));
  const money = estimateRecipeMoney(ings, shopNames, listPaidPrices(), skipped);
  return { ...gaps, cookCost: money.cook, shopCost: money.shop, skipped };
}

export function recipeNeed(recipeId: number, pantryItems: string[], pantryReady?: string[]) {
  return withMoney(ingredientsFor(recipeId), pantryReady ?? preparedPantry(pantryItems), listRecipeSkips(recipeId));
}

export function recipeNeedMany(ids: number[], pantryItems: string[]) {
  const pantry = preparedPantry(pantryItems);
  const index = indexPantry(pantry);
  const byId = ingredientsForMany(ids);
  const skips = skipsByRecipe(ids);
  const out = new Map<number, { have: string[]; missing: string[]; cookCost: number; shopCost: number; skipped: string[] }>();
  for (const id of ids) out.set(id, withMoney(byId.get(id) || [], pantry, skips.get(id) || [], index));
  return out;
}

export function matchPantryRecipes(
  pantryItems: string[],
  dishKind: DishKind = "meal",
  skip?: (title: string, ingredients: string[]) => boolean,
  limit = 40,
  viewerId?: number,
): PantryMatch[] {
  ensureHouseSauceRecipes();
  ensureDessertRecipes();
  const recipes = getDb()
    .prepare(`SELECT ${RECIPE_SELECT} FROM recipes WHERE active = 1 AND COALESCE(dish_kind, 'meal') = ?`)
    .all(dishKind) as RecipeRow[];

  const ids = recipes.map((row) => row.id);
  const byId = ingredientsForMany(ids);
  const index = indexPantry(preparedPantry(pantryItems));
  const minIngs = dishKind === "sauce" ? 2 : 3;
  const eaters = presentEaters(viewerId);
  const styles = eaters.map((row) => row.eatStyle);
  const ranked: (PantryMatch & { eatScore: number })[] = [];
  for (const row of recipes) {
    const ings = byId.get(row.id) || [];
    const title = decodeHtml(row.title);
    if (skip?.(title, ings.map((ing) => ing.name))) continue;
    const { have, missing } = gapsFor(ings, index);
    const counted = have.length + missing.length;
    if (counted < minIngs || !have.length) continue;
    const plate = { title, protein: row.protein, ingredients: [...have, ...missing] };
    ranked.push({
      id: row.id,
      title,
      imageUrl: row.image_url || "",
      cuisine: row.cuisine,
      cookTimeMin: row.cook_time_min,
      have,
      missing,
      cookCost: 0,
      shopCost: 0,
      coverage: have.length / counted,
      canMake: missing.length === 0,
      eatHint: eatFitHint(eaters, plate) || undefined,
      eatScore: houseEatScore(styles, plate),
    });
  }

  const top = ranked
    .sort(
      (a, b) =>
        Number(b.canMake) - Number(a.canMake) ||
        b.eatScore - a.eatScore ||
        b.coverage - a.coverage ||
        a.missing.length - b.missing.length,
    )
    .slice(0, limit);
  const priced = top.length ? recipeNeedMany(top.map((row) => row.id), pantryItems) : null;
  return top.map(({ eatScore: _eatScore, ...row }) => {
    const need = priced?.get(row.id);
    return { ...row, cookCost: need?.cookCost ?? 0, shopCost: need?.shopCost ?? 0 };
  });
}

export function matchTogetherRecipes(
  mineItems: string[],
  combinedItems: string[],
  soloItems: string[][],
  dishKind: DishKind = "meal",
  skip?: (title: string, ingredients: string[]) => boolean,
  limit = 40,
  viewerId?: number,
): PantryMatch[] {
  ensureHouseSauceRecipes();
  ensureDessertRecipes();
  const recipes = getDb()
    .prepare(`SELECT ${RECIPE_SELECT} FROM recipes WHERE active = 1 AND COALESCE(dish_kind, 'meal') = ?`)
    .all(dishKind) as RecipeRow[];
  const byId = ingredientsForMany(recipes.map((row) => row.id));
  const combined = indexPantry(preparedPantry(combinedItems));
  const mineIdx = indexPantry(preparedPantry(mineItems));
  const solos = soloItems.map((items) => indexPantry(preparedPantry(items)));
  const minIngs = dishKind === "sauce" ? 2 : 3;
  const eaters = presentEaters(viewerId);
  const styles = eaters.map((row) => row.eatStyle);
  type Ranked = PantryMatch & { eatScore: number };
  const unlocked: Ranked[] = [];
  const mine: Ranked[] = [];

  function rank(row: RecipeRow, title: string, gaps: { have: string[]; missing: string[] }, paired: boolean): Ranked | null {
    const counted = gaps.have.length + gaps.missing.length;
    if (counted < minIngs || !gaps.have.length) return null;
    const plate = { title, protein: row.protein, ingredients: [...gaps.have, ...gaps.missing] };
    return {
      id: row.id,
      title,
      imageUrl: row.image_url || "",
      cuisine: row.cuisine,
      cookTimeMin: row.cook_time_min,
      have: gaps.have,
      missing: gaps.missing,
      cookCost: 0,
      shopCost: 0,
      coverage: gaps.have.length / counted,
      canMake: gaps.missing.length === 0,
      eatHint: eatFitHint(eaters, plate) || undefined,
      paired,
      eatScore: houseEatScore(styles, plate),
    };
  }

  const byScore = (a: Ranked, b: Ranked) =>
    Number(b.canMake) - Number(a.canMake) || b.eatScore - a.eatScore || b.coverage - a.coverage || a.missing.length - b.missing.length;

  for (const row of recipes) {
    const ings = byId.get(row.id) || [];
    const title = decodeHtml(row.title);
    if (skip?.(title, ings.map((ing) => ing.name))) continue;
    const together = gapsFor(ings, combined);
    const unlockedRow = rank(row, title, together, true);
    if (unlockedRow && pairingHelps(together.missing.length, solos.map((idx) => gapsFor(ings, idx).missing.length))) {
      unlocked.push(unlockedRow);
    }
    const mineRow = rank(row, title, gapsFor(ings, mineIdx), false);
    if (mineRow) mine.push(mineRow);
  }

  const seen = new Set<number>();
  const picked: Ranked[] = [];
  for (const row of unlocked.sort(byScore)) {
    if (picked.length >= limit) break;
    seen.add(row.id);
    picked.push(row);
  }
  for (const row of mine.sort(byScore)) {
    if (picked.length >= limit) break;
    if (seen.has(row.id)) continue;
    picked.push(row);
  }

  const pairedIds = picked.filter((row) => row.paired).map((row) => row.id);
  const mineIds = picked.filter((row) => !row.paired).map((row) => row.id);
  const pairedNeed = pairedIds.length ? recipeNeedMany(pairedIds, combinedItems) : null;
  const mineNeed = mineIds.length ? recipeNeedMany(mineIds, mineItems) : null;
  return picked.map(({ eatScore: _eatScore, ...row }) => {
    const need = (row.paired ? pairedNeed : mineNeed)?.get(row.id);
    return { ...row, cookCost: need?.cookCost ?? 0, shopCost: need?.shopCost ?? 0 };
  });
}

