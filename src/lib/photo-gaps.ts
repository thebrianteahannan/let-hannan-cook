import { getDb } from "@/lib/db";
import { ensureDesserts } from "@/lib/desserts";
import { ensureSauces } from "@/lib/sauces";

export type PhotoGap = {
  id: number;
  title: string;
  cuisine: string;
  sourceName: string;
  kind: "recipe" | "dessert" | "sauce";
};

export function photoGaps() {
  ensureDesserts();
  ensureSauces();
  const db = getDb();
  const recipeHave = (db.prepare("SELECT COUNT(*) AS n FROM recipes WHERE active = 1 AND image_url != ''").get() as { n: number }).n;
  const recipeTotal = (db.prepare("SELECT COUNT(*) AS n FROM recipes WHERE active = 1").get() as { n: number }).n;
  const dessertHave = (db.prepare("SELECT COUNT(*) AS n FROM desserts WHERE image_url != ''").get() as { n: number }).n;
  const dessertTotal = (db.prepare("SELECT COUNT(*) AS n FROM desserts").get() as { n: number }).n;
  const sauceHave = (db.prepare("SELECT COUNT(*) AS n FROM sauces WHERE image_url != ''").get() as { n: number }).n;
  const sauceTotal = (db.prepare("SELECT COUNT(*) AS n FROM sauces").get() as { n: number }).n;
  const recipes = db
    .prepare(
      `SELECT id, title, cuisine, source_name AS sourceName
       FROM recipes
       WHERE active = 1 AND (image_url IS NULL OR image_url = '')
       ORDER BY title`,
    )
    .all() as { id: number; title: string; cuisine: string; sourceName: string }[];
  const desserts = db
    .prepare(
      `SELECT id, name AS title, category AS cuisine
       FROM desserts
       WHERE image_url = ''
       ORDER BY name`,
    )
    .all() as { id: number; title: string; cuisine: string }[];
  const sauces = db
    .prepare(
      `SELECT id, name AS title, category AS cuisine
       FROM sauces
       WHERE image_url = ''
       ORDER BY name`,
    )
    .all() as { id: number; title: string; cuisine: string }[];
  return {
    recipeHave,
    recipeTotal,
    dessertHave,
    dessertTotal,
    sauceHave,
    sauceTotal,
    recipes: recipes.map((row) => ({ ...row, kind: "recipe" as const })),
    desserts: desserts.map((row) => ({ ...row, sourceName: "Vote · Desserts", kind: "dessert" as const })),
    sauces: sauces.map((row) => ({ ...row, sourceName: "Vote · Sauces", kind: "sauce" as const })),
  };
}
