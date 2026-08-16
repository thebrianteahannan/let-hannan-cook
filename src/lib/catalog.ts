import { getDb } from "@/lib/db";
import { dishKindOf } from "@/lib/dish-kind";
import { toCard } from "@/lib/recipes";

export type NewRecipe = {
  title: string;
  summary: string;
  instructions: string;
  cookTimeMin: number;
  servings: number;
  cuisine: string;
  protein: string;
  ingredients: { name: string; quantity: number; unit: string; aisle: string; optional?: boolean }[];
};

export function listRecipes() {
  const rows = getDb()
    .prepare(
      `SELECT id, title, summary, instructions, image_path, image_url, source_name, source_url, feed_name, cook_time_min, servings, cuisine, protein, active
       FROM recipes ORDER BY title`,
    )
    .all() as {
      id: number;
      title: string;
      summary: string;
      instructions: string;
      image_path: string;
      image_url: string;
      source_name: string;
      source_url: string;
      feed_name: string;
      cook_time_min: number;
      servings: number;
      cuisine: string;
      protein: string;
      active: number;
    }[];
  return rows.map((row) => ({
    ...toCard(row),
    active: Boolean(row.active),
  }));
}

export function createRecipe(input: NewRecipe) {
  const db = getDb();
  const tx = db.transaction(() => {
    const result = db
      .prepare(
        `INSERT INTO recipes (title, summary, instructions, image_path, image_url, source_name, source_url, feed_name, cook_time_min, servings, cuisine, protein, active, dish_kind)
         VALUES (?, ?, ?, ?, '', 'House pack', '', 'House', ?, ?, ?, ?, 1, ?)`,
      )
      .run(
        input.title,
        input.summary,
        input.instructions,
        input.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        input.cookTimeMin,
        input.servings,
        input.cuisine,
        input.protein,
        dishKindOf(input.title),
      );
    const recipeId = Number(result.lastInsertRowid);
    const insertIng = db.prepare("INSERT OR IGNORE INTO ingredients (name, aisle) VALUES (?, ?)");
    const getIng = db.prepare("SELECT id FROM ingredients WHERE name = ?");
    const link = db.prepare(
      "INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit, optional) VALUES (?, ?, ?, ?, ?)",
    );
    for (const ing of input.ingredients) {
      const name = ing.name.trim().toLowerCase();
      insertIng.run(name, ing.aisle);
      const row = getIng.get(name) as { id: number };
      link.run(recipeId, row.id, ing.quantity, ing.unit, ing.optional ? 1 : 0);
    }
    return recipeId;
  });
  return tx();
}

export function setRecipeActive(id: number, active: boolean) {
  const result = getDb().prepare("UPDATE recipes SET active = ? WHERE id = ?").run(active ? 1 : 0, id);
  if (result.changes === 0) {
    const err = new Error("Recipe not found");
    (err as Error & { status: number }).status = 404;
    throw err;
  }
}
