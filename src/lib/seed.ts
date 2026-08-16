import fs from "fs";
import path from "path";
import type { Db } from "@/lib/sqlite";

type SeedIng = {
  name: string;
  quantity: number;
  unit: string;
  aisle: string;
  optional?: boolean;
};

type SeedRecipe = {
  title: string;
  summary: string;
  instructions: string;
  cook_time_min: number;
  servings: number;
  cuisine: string;
  protein: string;
  image_path: string;
  ingredients: SeedIng[];
};

function seedDir() {
  return process.env.SEED_DIR || path.join(process.cwd(), "data", "seed");
}

function loadRecipes(): SeedRecipe[] {
  const dir = seedDir();
  if (!fs.existsSync(dir)) return [];
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
  return files.flatMap((file) => JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")) as SeedRecipe[]);
}

function upsertIngredient(db: Db, name: string, aisle: string) {
  const key = name.trim().toLowerCase();
  db.prepare("INSERT OR IGNORE INTO ingredients (name, aisle) VALUES (?, ?)").run(key, aisle);
  const row = db.prepare("SELECT id FROM ingredients WHERE name = ?").get(key) as { id: number };
  return row.id;
}

export function seedIfEmpty(db: Db) {
  const count = db.prepare("SELECT COUNT(*) AS n FROM recipes").get() as { n: number };
  if (count.n > 0) return;
  const recipes = loadRecipes();
  const insertRecipe = db.prepare(`
    INSERT INTO recipes (title, summary, instructions, image_path, cook_time_min, servings, cuisine, protein, active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);
  const insertRi = db.prepare(`
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit, optional)
    VALUES (?, ?, ?, ?, ?)
  `);
  const tx = db.transaction(() => {
    for (const recipe of recipes) {
      const result = insertRecipe.run(
        recipe.title,
        recipe.summary,
        recipe.instructions,
        recipe.image_path,
        recipe.cook_time_min,
        recipe.servings,
        recipe.cuisine,
        recipe.protein,
      );
      const recipeId = Number(result.lastInsertRowid);
      for (const ing of recipe.ingredients) {
        const ingredientId = upsertIngredient(db, ing.name, ing.aisle);
        insertRi.run(recipeId, ingredientId, ing.quantity, ing.unit, ing.optional ? 1 : 0);
      }
    }
  });
  tx();
  console.log(`Seeded ${recipes.length} recipes`);
}
