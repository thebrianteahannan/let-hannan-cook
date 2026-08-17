import { getDb } from "@/lib/db";
import { decodeHtml } from "@/lib/format";
import type { IngredientLine, RecipeCard } from "@/lib/types";

export type RecipeRow = {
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
  parent_id?: number | null;
  variant_note?: string;
};

export const RECIPE_SELECT =
  "id, title, summary, instructions, image_path, image_url, source_name, source_url, feed_name, cook_time_min, servings, cuisine, protein, parent_id, variant_note";

function toLine(row: { name: string; quantity: number; unit: string; optional: number; aisle: string }): IngredientLine {
  return {
    name: row.name,
    quantity: row.quantity,
    unit: row.unit,
    optional: Boolean(row.optional),
    aisle: row.aisle,
  };
}

export function ingredientsFor(recipeId: number): IngredientLine[] {
  return getDb()
    .prepare(
      `SELECT i.name, ri.quantity, ri.unit, ri.optional, i.aisle
       FROM recipe_ingredients ri
       JOIN ingredients i ON i.id = ri.ingredient_id
       WHERE ri.recipe_id = ?
       ORDER BY i.aisle, i.name`,
    )
    .all(recipeId)
    .map((row) => toLine(row as { name: string; quantity: number; unit: string; optional: number; aisle: string }));
}

export function ingredientsForMany(ids: number[]) {
  const out = new Map<number, IngredientLine[]>();
  for (const id of ids) out.set(id, []);
  if (!ids.length) return out;
  const rows = getDb()
    .prepare(
      `SELECT ri.recipe_id AS recipeId, i.name, ri.quantity, ri.unit, ri.optional, i.aisle
       FROM recipe_ingredients ri
       JOIN ingredients i ON i.id = ri.ingredient_id
       WHERE ri.recipe_id IN (${ids.map(() => "?").join(",")})
       ORDER BY i.aisle, i.name`,
    )
    .all(...ids) as { recipeId: number; name: string; quantity: number; unit: string; optional: number; aisle: string }[];
  for (const row of rows) {
    const list = out.get(row.recipeId) || [];
    list.push(toLine(row));
    out.set(row.recipeId, list);
  }
  return out;
}

export function toCard(row: RecipeRow, ingredients?: IngredientLine[]): RecipeCard {
  return {
    id: row.id,
    title: decodeHtml(row.title),
    summary: decodeHtml(row.summary),
    instructions: decodeHtml(row.instructions),
    imagePath: row.image_path,
    imageUrl: row.image_url || "",
    sourceName: decodeHtml(row.source_name || "House pack"),
    sourceUrl: row.source_url || "",
    feedName: row.feed_name || "House",
    cookTimeMin: row.cook_time_min,
    servings: row.servings,
    cuisine: row.cuisine,
    protein: row.protein,
    ingredients: ingredients ?? ingredientsFor(row.id),
    parentId: row.parent_id || null,
    variantNote: decodeHtml(row.variant_note || ""),
  };
}

export function toCards(rows: RecipeRow[]): RecipeCard[] {
  const ings = ingredientsForMany(rows.map((row) => row.id));
  return rows.map((row) => toCard(row, ings.get(row.id) || []));
}

export function recipeById(id: number) {
  const row = getDb().prepare(`SELECT ${RECIPE_SELECT} FROM recipes WHERE id = ?`).get(id) as RecipeRow | undefined;
  return row ? toCard(row) : null;
}

export function listRecipePicks() {
  const rows = getDb()
    .prepare(
      `SELECT id, title, cuisine, image_url AS imageUrl, cook_time_min AS cookTimeMin, protein,
              parent_id AS parentId, variant_note AS variantNote,
              COALESCE(dish_kind, 'meal') AS dishKind
       FROM recipes WHERE active = 1 ORDER BY title`,
    )
    .all() as {
      id: number;
      title: string;
      cuisine: string;
      imageUrl: string;
      cookTimeMin: number;
      protein: string;
      parentId: number | null;
      variantNote: string;
      dishKind: "meal" | "sauce" | "dessert";
    }[];
  return rows.map((row) => ({ ...row, title: decodeHtml(row.title), variantNote: decodeHtml(row.variantNote || "") }));
}

export function recipeCatalogStats() {
  const db = getDb();
  const recipes = (db.prepare("SELECT COUNT(*) AS n FROM recipes WHERE active = 1").get() as { n: number }).n;
  const feeds = db
    .prepare(
      `SELECT COALESCE(NULLIF(TRIM(feed_name), ''), 'House') AS name, COUNT(*) AS count
       FROM recipes WHERE active = 1
       GROUP BY COALESCE(NULLIF(TRIM(feed_name), ''), 'House')
       ORDER BY count DESC, name`,
    )
    .all() as { name: string; count: number }[];
  return { recipes, sources: feeds.length, feeds: feeds.slice(0, 8) };
}

export function recipeGraph() {
  const db = getDb();
  const recipes = db
    .prepare("SELECT id, title, cuisine, protein, image_path AS imagePath FROM recipes WHERE active = 1")
    .all() as { id: number; title: string; cuisine: string; protein: string; imagePath: string }[];
  const links = db
    .prepare(
      `SELECT ri.recipe_id AS recipeId, i.id AS ingredientId, i.name
       FROM recipe_ingredients ri JOIN ingredients i ON i.id = ri.ingredient_id`,
    )
    .all() as { recipeId: number; ingredientId: number; name: string }[];
  const byRecipe = new Map<number, { ids: number[]; names: Map<number, string> }>();
  for (const link of links) {
    const cur = byRecipe.get(link.recipeId) || { ids: [] as number[], names: new Map<number, string>() };
    cur.ids.push(link.ingredientId);
    cur.names.set(link.ingredientId, link.name);
    byRecipe.set(link.recipeId, cur);
  }
  return recipes.map((recipe) => {
    const ings = byRecipe.get(recipe.id) || { ids: [], names: new Map() };
    return {
      id: recipe.id,
      title: recipe.title,
      cuisine: recipe.cuisine,
      protein: recipe.protein,
      imagePath: recipe.imagePath,
      ingredientIds: ings.ids,
      ingredientNames: ings.names,
    };
  });
}
