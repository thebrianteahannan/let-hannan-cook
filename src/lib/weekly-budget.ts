import { recipeAllergyNow } from "@/lib/allergies";
import { upcomingDays } from "@/lib/cook-week";
import { getDb } from "@/lib/db";
import { decodeHtml } from "@/lib/format";
import { listInterestedRecipes } from "@/lib/interested";
import { namesMatch, recipeNeedMany } from "@/lib/pantry";
import { latestPantryItems } from "@/lib/pantry-store";
import { listPaidPrices } from "@/lib/receipts";
import { ingredientsForMany, RECIPE_SELECT, type RecipeRow } from "@/lib/recipes";
import { estimateLine } from "@/lib/shop-prices";
import { shopSame } from "@/lib/shopping";

export type BudgetDish = {
  id: number;
  title: string;
  cookOn: string;
  snapshotId: number | null;
  shopCost: number;
  cuisine: string;
  protein: string;
};

export type BudgetCandidate = {
  id: number;
  title: string;
  shopCost: number;
  cuisine: string;
  protein: string;
  imageUrl: string;
};

export type BudgetSwap = {
  fromId: number;
  fromTitle: string;
  fromSnapshotId: number | null;
  fromCookOn: string;
  fromShop: number;
  toId: number;
  toTitle: string;
  toShop: number;
  toImageUrl: string;
  save: number;
  weekAfter: number;
};

function money(n: number) {
  return Math.round(n * 100) / 100;
}

export function parseWeeklyBudget(raw: unknown): number {
  const n = typeof raw === "number" ? raw : Number(String(raw ?? "").replace(/[$,\s]/g, ""));
  if (!Number.isFinite(n) || n <= 0) return 0;
  return money(Math.min(n, 5000));
}

export function getWeeklyBudget(): number {
  const row = getDb().prepare("SELECT value FROM house_settings WHERE key = ?").get("weekly_budget") as { value: string } | undefined;
  return parseWeeklyBudget(row?.value);
}

export function setWeeklyBudget(raw: unknown): number {
  const value = parseWeeklyBudget(raw);
  getDb()
    .prepare(
      `INSERT INTO house_settings (key, value) VALUES ('weekly_budget', ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    )
    .run(String(value));
  return value;
}

export function weekCookDates(now = new Date()): string[] {
  return upcomingDays(now).map((day) => day.date);
}

type NeedLine = { name: string; quantity: number; unit: string; aisle: string };

function mergeNeedLines(lines: NeedLine[]): NeedLine[] {
  const out: NeedLine[] = [];
  for (const next of lines) {
    const hit = out.find((item) => shopSame(item.name, next.name, item.unit, next.unit));
    if (!hit) out.push({ ...next });
    else hit.quantity += next.quantity;
  }
  return out;
}

export function shopCostForIds(ids: number[], pantry: string[]): number {
  const unique = [...new Set(ids)];
  if (!unique.length) return 0;
  const needs = recipeNeedMany(unique, pantry);
  const byId = ingredientsForMany(unique);
  const lines: NeedLine[] = [];
  for (const id of unique) {
    const need = needs.get(id);
    if (!need) continue;
    const ings = byId.get(id) || [];
    for (const name of need.missing) {
      const hit = ings.find((ing) => namesMatch(name, ing.name));
      lines.push({
        name: hit?.name || name,
        quantity: hit?.quantity || 1,
        unit: hit?.unit || "item",
        aisle: hit?.aisle || "other",
      });
    }
  }
  const paid = listPaidPrices();
  return money(mergeNeedLines(lines).reduce((sum, line) => sum + estimateLine(line, undefined, paid), 0));
}

export function pickBudgetSwaps(
  planned: BudgetDish[],
  candidates: BudgetCandidate[],
  spent: number,
  budget: number,
  weekAfter: (ids: number[]) => number,
  limit = 4,
): BudgetSwap[] {
  const out: BudgetSwap[] = [];
  const usedTo = new Set<number>();
  const plannedIds = planned.map((row) => row.id);
  const over = money(Math.max(0, spent - budget));
  const expensive = [...planned]
    .filter((row) => row.shopCost >= Math.max(over, 1))
    .sort((a, b) => b.shopCost - a.shopCost);
  for (const dish of expensive) {
    if (out.length >= limit) continue;
    const ranked = candidates
      .filter((row) => row.id !== dish.id && !usedTo.has(row.id) && !plannedIds.includes(row.id) && row.shopCost + 0.5 < dish.shopCost)
      .map((row) => {
        const after = weekAfter(plannedIds.map((id) => (id === dish.id ? row.id : id)));
        const same = (row.protein && row.protein === dish.protein) || (row.cuisine && row.cuisine === dish.cuisine);
        return { row, after, save: money(spent - after), same };
      })
      .filter((row) => row.save > 0.5)
      .sort((a, b) => Number(b.after <= budget) - Number(a.after <= budget) || Number(b.same) - Number(a.same) || b.save - a.save);
    for (const pick of ranked.slice(0, 2)) {
      if (out.length >= limit) break;
      usedTo.add(pick.row.id);
      out.push({
        fromId: dish.id,
        fromTitle: dish.title,
        fromSnapshotId: dish.snapshotId,
        fromCookOn: dish.cookOn,
        fromShop: dish.shopCost,
        toId: pick.row.id,
        toTitle: pick.row.title,
        toShop: pick.row.shopCost,
        toImageUrl: pick.row.imageUrl,
        save: pick.save,
        weekAfter: pick.after,
      });
    }
  }
  return out;
}

function loadCandidates(plannedIds: Set<number>, proteins: string[], cuisines: string[], pantry: string[]): BudgetCandidate[] {
  const rows = getDb()
    .prepare(`SELECT ${RECIPE_SELECT} FROM recipes WHERE active = 1 AND COALESCE(dish_kind, 'meal') = 'meal'`)
    .all() as RecipeRow[];
  const preferred = rows.filter((row) => !plannedIds.has(row.id) && (proteins.includes(row.protein) || cuisines.includes(row.cuisine)));
  const rest = rows.filter((row) => !plannedIds.has(row.id) && !preferred.includes(row));
  const picked = [...preferred, ...rest].slice(0, 80);
  const ids = picked.map((row) => row.id);
  const needs = recipeNeedMany(ids, pantry);
  const ings = ingredientsForMany(ids);
  const out: BudgetCandidate[] = [];
  for (const row of picked) {
    const title = decodeHtml(row.title);
    const names = (ings.get(row.id) || []).map((ing) => ing.name);
    if (recipeAllergyNow(title, names)) continue;
    const need = needs.get(row.id);
    if (!need) continue;
    out.push({
      id: row.id,
      title,
      shopCost: need.shopCost,
      cuisine: row.cuisine,
      protein: row.protein,
      imageUrl: row.image_url || "",
    });
  }
  return out;
}

export function weekBudgetStatus(viewerId?: number, now = new Date()) {
  const budget = getWeeklyBudget();
  const dates = weekCookDates(now);
  if (budget <= 0) {
    return { budget: 0, spent: 0, over: 0, under: 0, dates, dishes: [] as Omit<BudgetDish, "cuisine" | "protein">[], swaps: [] as BudgetSwap[] };
  }
  const window = new Set(dates);
  const planned = listInterestedRecipes(viewerId).filter((row) => row.onMenu && row.cookOn && window.has(row.cookOn));
  const pantry = latestPantryItems(viewerId);
  const spent = shopCostForIds(
    planned.map((row) => row.id),
    pantry,
  );
  const dishes: BudgetDish[] = planned.map((row) => ({
    id: row.id,
    title: row.title,
    cookOn: row.cookOn as string,
    snapshotId: row.snapshotId,
    shopCost: row.shopCost,
    cuisine: row.cuisine,
    protein: row.protein,
  }));
  const over = money(Math.max(0, spent - budget));
  const swaps =
    over > 0
      ? pickBudgetSwaps(
          dishes,
          loadCandidates(
            new Set(dishes.map((row) => row.id)),
            [...new Set(dishes.map((row) => row.protein).filter(Boolean))],
            [...new Set(dishes.map((row) => row.cuisine).filter(Boolean))],
            pantry,
          ),
          spent,
          budget,
          (ids) => shopCostForIds(ids, pantry),
        )
      : [];
  return {
    budget,
    spent,
    over,
    under: money(Math.max(0, budget - spent)),
    dates,
    dishes: dishes.map((row) => ({
      id: row.id,
      title: row.title,
      cookOn: row.cookOn,
      snapshotId: row.snapshotId,
      shopCost: row.shopCost,
    })),
    swaps,
  };
}
