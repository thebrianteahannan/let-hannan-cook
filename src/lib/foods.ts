import { getDb } from "@/lib/db";
import { FOODS } from "@/lib/food-catalog";
import { DECK_PAGE } from "@/lib/swipe";
import { computePopularity } from "@/lib/week-plan";
import type { Direction, FoodItem } from "@/lib/types";

export function ensureFoods() {
  const db = getDb();
  const insert = db.prepare("INSERT OR IGNORE INTO ingredients (name, aisle) VALUES (?, ?)");
  for (const food of FOODS) insert.run(food.name, food.aisle);
}

export function foodImage(name: string, stored = "") {
  if (stored) return stored;
  const row = getDb().prepare("SELECT image_url AS imageUrl FROM ingredients WHERE name = ?").get(name) as { imageUrl: string } | undefined;
  if (row?.imageUrl) return row.imageUrl;
  const slug = name
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
  return `https://www.themealdb.com/images/ingredients/${encodeURIComponent(slug)}.png`;
}

function toFood(row: { id: number; name: string; aisle: string; imageUrl?: string }): FoodItem {
  return { id: row.id, name: row.name, aisle: row.aisle, imageUrl: foodImage(row.name, row.imageUrl || "") };
}

export function foodDeckFor(guestId: number, aisle?: string): FoodItem[] {
  ensureFoods();
  const useAisle = Boolean(aisle && aisle !== "All");
  const rows = getDb()
    .prepare(
      `SELECT id, name, aisle, image_url AS imageUrl FROM ingredients
       WHERE name NOT IN ('water', 'ice')
         ${useAisle ? "AND aisle = ?" : ""}
         AND id NOT IN (SELECT ingredient_id FROM food_swipes WHERE guest_id = ?)
       ORDER BY RANDOM()
       LIMIT ?`,
    )
    .all(...(useAisle ? [aisle, guestId, DECK_PAGE] : [guestId, DECK_PAGE])) as { id: number; name: string; aisle: string; imageUrl: string }[];
  return rows.map(toFood);
}

export function recordFoodSwipe(guestId: number, ingredientId: number, direction: Direction) {
  const db = getDb();
  const food = db.prepare("SELECT id FROM ingredients WHERE id = ?").get(ingredientId);
  if (!food) {
    const err = new Error("Food not found");
    (err as Error & { status: number }).status = 404;
    throw err;
  }
  db.prepare(
    `INSERT INTO food_swipes (guest_id, ingredient_id, direction, created_at)
     VALUES (?, ?, ?, datetime('now'))
     ON CONFLICT(guest_id, ingredient_id)
     DO UPDATE SET direction = excluded.direction, created_at = excluded.created_at`,
  ).run(guestId, ingredientId, direction);
  return { remaining: foodDeckFor(guestId).length };
}

export function undoFoodSwipe(guestId: number) {
  const row = getDb()
    .prepare(
      `SELECT id FROM food_swipes
       WHERE guest_id = ?
         AND created_at >= datetime('now', '-10 seconds')
       ORDER BY id DESC LIMIT 1`,
    )
    .get(guestId) as { id: number } | undefined;
  if (!row) {
    const err = new Error("Nothing to undo");
    (err as Error & { status: number }).status = 400;
    throw err;
  }
  getDb().prepare("DELETE FROM food_swipes WHERE id = ?").run(row.id);
  return { remaining: foodDeckFor(guestId).length };
}

export function foodBoardData() {
  ensureFoods();
  const db = getDb();
  const foods = db
    .prepare("SELECT id, name, aisle, image_url AS imageUrl FROM ingredients WHERE name NOT IN ('water', 'ice')")
    .all() as { id: number; name: string; aisle: string; imageUrl: string }[];
  const swipes = db
    .prepare("SELECT ingredient_id AS recipeId, direction, created_at AS createdAt FROM food_swipes")
    .all() as { recipeId: number; direction: "like" | "pass"; createdAt: string }[];
  const pops = computePopularity(swipes, foods.map((f) => f.id));
  const voters = db
    .prepare(
      `SELECT s.ingredient_id AS foodId, s.direction, g.display_name AS name
       FROM food_swipes s JOIN guests g ON g.id = s.guest_id`,
    )
    .all() as { foodId: number; direction: string; name: string }[];

  const names = new Map<number, { liked: string[]; passed: string[] }>();
  for (const v of voters) {
    const cur = names.get(v.foodId) || { liked: [], passed: [] };
    if (v.direction === "like") cur.liked.push(v.name);
    else cur.passed.push(v.name);
    names.set(v.foodId, cur);
  }

  const byId = new Map(foods.map((f) => [f.id, f]));
  const rows = pops
    .map((p) => {
      const food = byId.get(p.recipeId);
      if (!food) return null;
      const who = names.get(p.recipeId) || { liked: [], passed: [] };
      return {
        id: food.id,
        title: food.name,
        imagePath: "",
        imageUrl: foodImage(food.name, food.imageUrl),
        cuisine: food.aisle,
        likes: p.likes,
        passes: p.passes,
        ratio: p.ratio,
        lastLikeAt: p.lastLikeAt,
        likedBy: who.liked,
        passedBy: who.passed,
      };
    })
    .filter((r): r is NonNullable<typeof r> => Boolean(r));

  const most = [...rows].sort((a, b) => b.likes - a.likes || b.ratio - a.ratio || (b.lastLikeAt || "").localeCompare(a.lastLikeAt || ""));
  const least = [...rows]
    .filter((r) => r.likes + r.passes > 0)
    .sort((a, b) => b.passes - a.passes || a.ratio - b.ratio || (a.lastLikeAt || "").localeCompare(b.lastLikeAt || ""));

  return { most, least };
}
