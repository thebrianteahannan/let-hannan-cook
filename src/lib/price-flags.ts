import { getDb } from "@/lib/db";
import { listOverrides } from "@/lib/price-overrides";
import { listPaidPrices } from "@/lib/receipts";
import { estimateIngredientMoney, housePrice } from "@/lib/shop-prices";

export const PRICE_FLAG = 8;

export type PriceFlag = {
  name: string;
  aisle: string;
  quantity: number;
  unit: string;
  cost: number;
  source: "override" | "receipt" | "estimate";
  recipe: string;
  recipes: number;
  override: number | null;
};

type Combo = {
  name: string;
  aisle: string;
  quantity: number;
  unit: string;
  title: string;
  recipes: number;
};

function norm(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

export function listPriceFlags() {
  const paid = listPaidPrices();
  const combos = getDb()
    .prepare(
      `SELECT i.name, i.aisle, ri.quantity, ri.unit, MIN(r.title) AS title, COUNT(DISTINCT r.id) AS recipes
       FROM recipe_ingredients ri
       JOIN ingredients i ON i.id = ri.ingredient_id
       JOIN recipes r ON r.id = ri.recipe_id
       WHERE r.active = 1 AND ri.optional = 0
       GROUP BY lower(i.name), i.aisle, ri.quantity, ri.unit`,
    )
    .all() as Combo[];

  const byName = new Map<string, PriceFlag>();
  for (const row of combos) {
    const money = estimateIngredientMoney(row, paid);
    if (money.cost <= 0) continue;
    const key = norm(row.name);
    const over = housePrice(row.name);
    const next: PriceFlag = {
      name: row.name,
      aisle: row.aisle,
      quantity: row.quantity,
      unit: row.unit,
      cost: money.cost,
      source: over != null ? "override" : money.paid ? "receipt" : "estimate",
      recipe: row.title,
      recipes: row.recipes,
      override: over,
    };
    const cur = byName.get(key);
    if (!cur || next.cost > cur.cost) {
      byName.set(key, { ...next, recipes: (cur?.recipes || 0) + row.recipes });
    } else {
      cur.recipes += row.recipes;
    }
  }

  const flags = [...byName.values()]
    .filter((row) => row.cost >= PRICE_FLAG && row.override == null)
    .sort((a, b) => b.cost - a.cost || a.name.localeCompare(b.name))
    .slice(0, 100);

  return { flags, overrides: listOverrides(), flagAt: PRICE_FLAG };
}
