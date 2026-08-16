import { getDb } from "@/lib/db";
import { findMeal } from "@/lib/providers/themealdb";
import { wikiDishImage } from "@/lib/providers/wiki-image";

type Missing = { id: number; title: string };

export async function enrichMissingImages() {
  const rows = getDb()
    .prepare("SELECT id, title FROM recipes WHERE image_url = '' AND active = 1")
    .all() as Missing[];
  let filled = 0;
  for (const row of rows) {
    try {
      const meal = await findMeal(row.title);
      if (meal?.imageUrl) {
        getDb()
          .prepare(
            `UPDATE recipes SET image_url = ?, source_name = CASE WHEN source_name = 'House pack' THEN ? ELSE source_name END,
             source_url = CASE WHEN source_url = '' THEN ? ELSE source_url END WHERE id = ?`,
          )
          .run(meal.imageUrl, meal.sourceName, meal.sourceUrl, row.id);
        filled += 1;
        continue;
      }
      const wiki = await wikiDishImage(row.title);
      if (wiki) {
        getDb().prepare("UPDATE recipes SET image_url = ?, source_url = CASE WHEN source_url = '' THEN ? ELSE source_url END WHERE id = ?").run(
          wiki.imageUrl,
          wiki.sourceUrl,
          row.id,
        );
        filled += 1;
      }
    } catch (error) {
      console.error(`Image lookup failed for ${row.title}`, error);
    }
  }
  console.log(`Filled ${filled} recipe images`);
  const { enrichFoodImages } = await import("@/lib/food-images");
  await enrichFoodImages(40);
  const { enrichSnackImages } = await import("@/lib/snacks");
  await enrichSnackImages(40);
  const { enrichCategoryImages } = await import("@/lib/categories");
  await enrichCategoryImages(20);
  const { enrichDrinkImages } = await import("@/lib/drinks");
  await enrichDrinkImages(40);
  const { enrichSauceImages } = await import("@/lib/sauces");
  let sauceFilled = 0;
  for (let i = 0; i < 8; i += 1) {
    const n = await enrichSauceImages(40);
    sauceFilled += n;
    if (!n) break;
  }
  const { enrichDessertImages } = await import("@/lib/desserts");
  let dessertFilled = 0;
  for (let i = 0; i < 4; i += 1) {
    const n = await enrichDessertImages(80);
    dessertFilled += n;
    if (!n) break;
  }
  return filled + dessertFilled + sauceFilled;
}

let started = false;
export function kickImageEnrichment() {
  if (started) return;
  started = true;
  setTimeout(() => {
    enrichMissingImages().catch((error) => console.error(error));
  }, 300);
}
