import { getDb } from "@/lib/db";
import { moneyNameSkipped } from "@/lib/shop-prices";

function fail(message: string, status: number) {
  const err = new Error(message);
  (err as Error & { status: number }).status = status;
  return err;
}

export function listRecipeSkips(recipeId: number): string[] {
  return (getDb().prepare("SELECT name FROM recipe_skips WHERE recipe_id = ? ORDER BY name").all(recipeId) as { name: string }[]).map(
    (row) => row.name,
  );
}

export function skipsByRecipe(ids: number[]): Map<number, string[]> {
  const out = new Map<number, string[]>();
  if (!ids.length) return out;
  const holes = ids.map(() => "?").join(",");
  const rows = getDb()
    .prepare(`SELECT recipe_id AS recipeId, name FROM recipe_skips WHERE recipe_id IN (${holes})`)
    .all(...ids) as { recipeId: number; name: string }[];
  for (const row of rows) {
    const cur = out.get(row.recipeId) || [];
    cur.push(row.name);
    out.set(row.recipeId, cur);
  }
  return out;
}

export function setRecipeSkip(recipeId: number, name: string, skip: boolean): string[] {
  const clean = name.trim().toLowerCase();
  if (!clean) throw fail("Pick an ingredient", 400);
  if (skip) {
    getDb().prepare("INSERT OR IGNORE INTO recipe_skips (recipe_id, name, created_at) VALUES (?, ?, ?)").run(recipeId, clean, new Date().toISOString());
  } else {
    getDb().prepare("DELETE FROM recipe_skips WHERE recipe_id = ? AND name = ?").run(recipeId, clean);
  }
  return listRecipeSkips(recipeId);
}

export function isSkipped(skipped: string[], name: string) {
  return moneyNameSkipped(skipped, name);
}
