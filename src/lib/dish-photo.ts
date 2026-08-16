import { getDb } from "@/lib/db";
import { titleFitsPhoto } from "@/lib/photo-fit";
import { searchMeals } from "@/lib/providers/themealdb";
import { wikiCommonsImage, wikiDishImage } from "@/lib/providers/wiki-image";

function queriesFor(name: string) {
  const raw = name.trim();
  const stripped = raw.replace(/\s+dessert$/i, "").trim();
  return [...new Set([raw, stripped].filter((q) => q.length > 2))];
}

function fromRecipes(name: string) {
  const key = name.trim().toLowerCase();
  if (!key) return "";
  const exact = getDb()
    .prepare(
      `SELECT image_url AS imageUrl FROM recipes
       WHERE active = 1 AND image_url != '' AND lower(title) = ?
       LIMIT 1`,
    )
    .get(key) as { imageUrl: string } | undefined;
  if (exact?.imageUrl) return exact.imageUrl;
  if (key.length < 6) return "";
  const rows = getDb()
    .prepare(
      `SELECT title, image_url AS imageUrl FROM recipes
       WHERE active = 1 AND image_url != '' AND lower(title) LIKE ?
       LIMIT 20`,
    )
    .all(`%${key.replace(/[%_]/g, "")}%`) as { title: string; imageUrl: string }[];
  return rows.find((row) => titleFitsPhoto(key, row.title))?.imageUrl || "";
}

export function storedDishPhoto(name: string) {
  return fromRecipes(name);
}

export async function lookupDishPhoto(name: string) {
  const queries = queriesFor(name);
  for (const q of queries) {
    const local = fromRecipes(q);
    if (local) return local;
  }
  for (const q of queries) {
    const meals = await searchMeals(q);
    const hit = meals.find((meal) => meal.imageUrl && titleFitsPhoto(q, meal.title));
    if (hit?.imageUrl) return hit.imageUrl;
  }
  for (const q of queries) {
    const commons = await wikiCommonsImage(`${q} food`, q);
    if (commons) return commons;
    const page = await wikiDishImage(q);
    if (page?.imageUrl && titleFitsPhoto(q, `${page.imageUrl} ${page.sourceUrl}`)) return page.imageUrl;
  }
  return "";
}
