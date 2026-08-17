import { getDb } from "@/lib/db";
import { dishKindOf, isSavoryNotDessert } from "@/lib/dish-kind";

let dessertAt = 0;

export function ensureDessertRecipes() {
  if (Date.now() - dessertAt < 8000) return;
  dessertAt = Date.now();
  const db = getDb();
  const rows = db.prepare("SELECT id, title, summary, cuisine, dish_kind AS dishKind FROM recipes").all() as {
    id: number;
    title: string;
    summary: string;
    cuisine: string;
    dishKind: string;
  }[];
  const toDessert = db.prepare("UPDATE recipes SET dish_kind = 'dessert' WHERE id = ?");
  const toMeal = db.prepare("UPDATE recipes SET dish_kind = 'meal' WHERE id = ?");
  for (const row of rows) {
    if (row.dishKind === "sauce") continue;
    if (dishKindOf(row.title, row.cuisine) === "dessert" || /\bdessert\b/i.test(row.summary || "")) {
      if (row.dishKind !== "dessert") toDessert.run(row.id);
      continue;
    }
    if (row.dishKind === "dessert" && isSavoryNotDessert(row.title)) toMeal.run(row.id);
  }
}
