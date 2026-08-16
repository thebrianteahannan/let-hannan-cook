import { getDb } from "@/lib/db";
import { recipeById } from "@/lib/recipes";

export type VariantPatch = {
  variantNote: string;
  title: string;
  summary: string;
  instructions: string;
  cookTimeMin: number;
  servings: number;
  ingredients: { name: string; quantity: number; unit: string; optional?: boolean }[];
};

type RecipeCopy = {
  id: number;
  title: string;
  summary: string;
  instructions: string;
  image_path: string;
  image_url: string;
  cook_time_min: number;
  servings: number;
  cuisine: string;
  protein: string;
  dish_kind: string | null;
  parent_id: number | null;
};

function notFound(message: string) {
  const err = new Error(message);
  (err as Error & { status: number }).status = 404;
  return err;
}

function notAllowed(message: string) {
  const err = new Error(message);
  (err as Error & { status: number }).status = 400;
  return err;
}

function replaceIngredients(recipeId: number, ingredients: VariantPatch["ingredients"]) {
  const db = getDb();
  db.prepare("DELETE FROM recipe_ingredients WHERE recipe_id = ?").run(recipeId);
  const insertIng = db.prepare("INSERT OR IGNORE INTO ingredients (name, aisle) VALUES (?, ?)");
  const getIng = db.prepare("SELECT id, aisle FROM ingredients WHERE name = ?");
  const link = db.prepare(
    "INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit, optional) VALUES (?, ?, ?, ?, ?)",
  );
  for (const ing of ingredients) {
    const name = ing.name.trim().toLowerCase();
    if (!name) continue;
    const existing = getIng.get(name) as { id: number; aisle: string } | undefined;
    if (!existing) insertIng.run(name, "other");
    const row = existing || (getIng.get(name) as { id: number; aisle: string });
    link.run(recipeId, row.id, ing.quantity, ing.unit, ing.optional ? 1 : 0);
  }
}

export function spawnVariant(recipeId: number) {
  const db = getDb();
  const src = db
    .prepare(
      `SELECT id, title, summary, instructions, image_path, image_url, cook_time_min, servings, cuisine, protein, dish_kind, parent_id
       FROM recipes WHERE id = ?`,
    )
    .get(recipeId) as RecipeCopy | undefined;
  if (!src) throw notFound("Recipe not found");
  const root = src.parent_id || src.id;
  const copy = db.transaction(() => {
    const result = db
      .prepare(
        `INSERT INTO recipes (
           title, summary, instructions, image_path, image_url, source_name, source_url, feed_name,
           cook_time_min, servings, cuisine, protein, active, dish_kind, parent_id, variant_note
         ) VALUES (?, ?, ?, ?, ?, 'House version', '', 'House', ?, ?, ?, ?, 1, ?, ?, '')`,
      )
      .run(
        src.title,
        src.summary,
        src.instructions,
        src.image_path,
        src.image_url || "",
        src.cook_time_min,
        src.servings,
        src.cuisine,
        src.protein,
        src.dish_kind || "meal",
        root,
      );
    const newId = Number(result.lastInsertRowid);
    const ings = db
      .prepare("SELECT ingredient_id, quantity, unit, optional FROM recipe_ingredients WHERE recipe_id = ?")
      .all(recipeId) as { ingredient_id: number; quantity: number; unit: string; optional: number }[];
    const link = db.prepare(
      "INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit, optional) VALUES (?, ?, ?, ?, ?)",
    );
    for (const ing of ings) link.run(newId, ing.ingredient_id, ing.quantity, ing.unit, ing.optional);
    return newId;
  });
  const card = recipeById(copy());
  if (!card) throw notFound("Recipe not found");
  return card;
}

export function updateVariant(id: number, input: VariantPatch) {
  const db = getDb();
  const row = db.prepare("SELECT id, parent_id AS parentId FROM recipes WHERE id = ?").get(id) as
    | { id: number; parentId: number | null }
    | undefined;
  if (!row) throw notFound("Recipe not found");
  if (!row.parentId) throw notAllowed("Only a saved version can be edited this way");
  db.transaction(() => {
    db.prepare(
      `UPDATE recipes
       SET title = ?, summary = ?, instructions = ?, cook_time_min = ?, servings = ?, variant_note = ?
       WHERE id = ?`,
    ).run(input.title.trim(), input.summary, input.instructions, input.cookTimeMin, input.servings, input.variantNote.trim(), id);
    replaceIngredients(id, input.ingredients);
  })();
  const card = recipeById(id);
  if (!card) throw notFound("Recipe not found");
  return card;
}
