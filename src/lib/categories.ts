import { RECIPE_CATEGORIES } from "@/lib/category-catalog";
import { getDb } from "@/lib/db";
import { wikiFoodImage } from "@/lib/providers/wiki-image";
import { DECK_PAGE } from "@/lib/swipe";
import { computePopularity } from "@/lib/week-plan";
import type { Direction, FoodItem } from "@/lib/types";

export function ensureCategories() {
  const db = getDb();
  const extra = (
    db.prepare("SELECT DISTINCT lower(trim(cuisine)) AS name FROM recipes WHERE active = 1 AND trim(cuisine) != ''").all() as { name: string }[]
  )
    .map((row) => row.name)
    .filter((name) => name && name !== "other");
  const names = [...new Set([...RECIPE_CATEGORIES, ...extra])];
  const insert = db.prepare("INSERT OR IGNORE INTO recipe_categories (name) VALUES (?)");
  for (const name of names) insert.run(name);
}

function recipePhoto(name: string) {
  const row = getDb()
    .prepare("SELECT image_url AS imageUrl FROM recipes WHERE lower(trim(cuisine)) = ? AND image_url != '' LIMIT 1")
    .get(name) as { imageUrl: string } | undefined;
  return row?.imageUrl || "";
}

function toItem(row: { id: number; name: string; imageUrl?: string }): FoodItem {
  return { id: row.id, name: row.name, aisle: "cuisine", imageUrl: row.imageUrl || recipePhoto(row.name) };
}

export function categoryDeckFor(guestId: number): FoodItem[] {
  ensureCategories();
  const rows = getDb()
    .prepare(
      `SELECT id, name, image_url AS imageUrl FROM recipe_categories
       WHERE id NOT IN (SELECT category_id FROM category_swipes WHERE guest_id = ?)
       ORDER BY RANDOM()
       LIMIT ?`,
    )
    .all(guestId, DECK_PAGE) as { id: number; name: string; imageUrl: string }[];
  return rows.map(toItem);
}

export function recordCategorySwipe(guestId: number, categoryId: number, direction: Direction) {
  const db = getDb();
  const row = db.prepare("SELECT id FROM recipe_categories WHERE id = ?").get(categoryId);
  if (!row) {
    const err = new Error("Category not found");
    (err as Error & { status: number }).status = 404;
    throw err;
  }
  db.prepare(
    `INSERT INTO category_swipes (guest_id, category_id, direction, created_at)
     VALUES (?, ?, ?, datetime('now'))
     ON CONFLICT(guest_id, category_id)
     DO UPDATE SET direction = excluded.direction, created_at = excluded.created_at`,
  ).run(guestId, categoryId, direction);
  return { remaining: categoryDeckFor(guestId).length };
}

export function undoCategorySwipe(guestId: number) {
  const row = getDb()
    .prepare(
      `SELECT id FROM category_swipes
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
  getDb().prepare("DELETE FROM category_swipes WHERE id = ?").run(row.id);
  return { remaining: categoryDeckFor(guestId).length };
}

export function storedCategoryImage(id: number) {
  const row = getDb().prepare("SELECT name, image_url AS imageUrl FROM recipe_categories WHERE id = ?").get(id) as
    | { name: string; imageUrl: string }
    | undefined;
  if (!row) return "";
  return row.imageUrl || recipePhoto(row.name);
}

export async function fillCategoryImages(ids: number[]) {
  const unique = [...new Set(ids.filter((id) => id > 0))];
  if (!unique.length) return;
  const placeholders = unique.map(() => "?").join(",");
  const rows = getDb()
    .prepare(`SELECT id, name, image_url AS imageUrl FROM recipe_categories WHERE id IN (${placeholders})`)
    .all(...unique) as { id: number; name: string; imageUrl: string }[];
  await Promise.all(
    rows
      .filter((row) => !row.imageUrl && !recipePhoto(row.name))
      .map(async (row) => {
        const url = await wikiFoodImage(`${row.name} cuisine`);
        if (url) getDb().prepare("UPDATE recipe_categories SET image_url = ? WHERE id = ?").run(url, row.id);
      }),
  );
}

export async function resolveCategoryImage(name: string) {
  const key = name.trim().toLowerCase();
  if (!key) return "";
  ensureCategories();
  const row = getDb().prepare("SELECT id, image_url AS imageUrl FROM recipe_categories WHERE name = ?").get(key) as
    | { id: number; imageUrl: string }
    | undefined;
  const fromRecipe = recipePhoto(key);
  if (row?.imageUrl) return row.imageUrl;
  if (fromRecipe) return fromRecipe;
  const url = await wikiFoodImage(`${key} cuisine`);
  if (url && row) getDb().prepare("UPDATE recipe_categories SET image_url = ? WHERE id = ?").run(url, row.id);
  return url || "";
}

export async function enrichCategoryImages(limit = 20) {
  ensureCategories();
  const rows = getDb()
    .prepare("SELECT id, name FROM recipe_categories WHERE image_url = '' LIMIT ?")
    .all(limit) as { id: number; name: string }[];
  if (!rows.length) return 0;
  let filled = 0;
  for (const row of rows) {
    try {
      const fromRecipe = recipePhoto(row.name);
      const url = fromRecipe || (await wikiFoodImage(`${row.name} cuisine`));
      if (url) {
        getDb().prepare("UPDATE recipe_categories SET image_url = ? WHERE id = ?").run(url, row.id);
        filled += 1;
      }
    } catch (error) {
      console.error(`Category image lookup failed for ${row.name}`, error);
    }
  }
  console.log(`Filled ${filled} category images`);
  return filled;
}

export function categoryBoardData() {
  ensureCategories();
  const db = getDb();
  const cats = db.prepare("SELECT id, name, image_url AS imageUrl FROM recipe_categories").all() as {
    id: number;
    name: string;
    imageUrl: string;
  }[];
  const swipes = db
    .prepare("SELECT category_id AS recipeId, direction, created_at AS createdAt FROM category_swipes")
    .all() as { recipeId: number; direction: "like" | "pass"; createdAt: string }[];
  const pops = computePopularity(swipes, cats.map((c) => c.id));
  const voters = db
    .prepare(
      `SELECT s.category_id AS categoryId, s.direction, g.display_name AS name
       FROM category_swipes s JOIN guests g ON g.id = s.guest_id`,
    )
    .all() as { categoryId: number; direction: string; name: string }[];

  const names = new Map<number, { liked: string[]; passed: string[] }>();
  for (const v of voters) {
    const cur = names.get(v.categoryId) || { liked: [], passed: [] };
    if (v.direction === "like") cur.liked.push(v.name);
    else cur.passed.push(v.name);
    names.set(v.categoryId, cur);
  }

  const byId = new Map(cats.map((c) => [c.id, c]));
  const rows = pops
    .map((p) => {
      const cat = byId.get(p.recipeId);
      if (!cat) return null;
      const who = names.get(p.recipeId) || { liked: [], passed: [] };
      return {
        id: cat.id,
        title: cat.name,
        imagePath: "",
        imageUrl: cat.imageUrl || recipePhoto(cat.name),
        cuisine: cat.name,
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
