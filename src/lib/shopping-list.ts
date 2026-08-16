import { getDb } from "@/lib/db";
import type { ShoppingItem } from "@/lib/types";
export { formatQty } from "@/lib/format";

const AISLE_ORDER = ["produce", "meat", "dairy", "pantry", "spices", "other"];

export function shoppingList(recipeIds: number[]): ShoppingItem[] {
  if (recipeIds.length === 0) return [];
  const placeholders = recipeIds.map(() => "?").join(", ");
  const rows = getDb()
    .prepare(
      `SELECT i.name, i.aisle, ri.quantity, ri.unit, ri.optional
       FROM recipe_ingredients ri
       JOIN ingredients i ON i.id = ri.ingredient_id
       WHERE ri.recipe_id IN (${placeholders})`,
    )
    .all(...recipeIds) as { name: string; aisle: string; quantity: number; unit: string; optional: number }[];

  const merged = new Map<string, ShoppingItem>();
  for (const row of rows) {
    if (row.optional) continue;
    const key = `${row.name}|${row.unit}`;
    const cur = merged.get(key);
    if (cur) cur.quantity += row.quantity;
    else merged.set(key, { name: row.name, quantity: row.quantity, unit: row.unit, aisle: row.aisle });
  }

  return [...merged.values()].sort((a, b) => {
    const aisle = AISLE_ORDER.indexOf(a.aisle) - AISLE_ORDER.indexOf(b.aisle);
    return aisle || a.name.localeCompare(b.name);
  });
}

