import { getDb } from "@/lib/db";
import { DRINKS } from "@/lib/drink-catalog";
import { wikiFoodImage } from "@/lib/providers/wiki-image";
import { DECK_PAGE } from "@/lib/swipe";
import { computePopularity } from "@/lib/week-plan";
import type { Direction, FoodItem } from "@/lib/types";

export function ensureDrinks() {
  const db = getDb();
  const n = (db.prepare("SELECT COUNT(*) AS n FROM drinks").get() as { n: number }).n;
  if (n >= DRINKS.length) return;
  const insert = db.prepare("INSERT OR IGNORE INTO drinks (name, category) VALUES (?, ?)");
  for (const drink of DRINKS) insert.run(drink.name, drink.category);
}

function toDrink(row: { id: number; name: string; category: string; imageUrl?: string }): FoodItem {
  return { id: row.id, name: row.name, aisle: row.category, imageUrl: row.imageUrl || "" };
}

export function drinkDeckFor(guestId: number, category?: string): FoodItem[] {
  ensureDrinks();
  const useCat = Boolean(category && category !== "All");
  const rows = getDb()
    .prepare(
      `SELECT id, name, category, image_url AS imageUrl FROM drinks
       WHERE id NOT IN (SELECT drink_id FROM drink_swipes WHERE guest_id = ?)
         ${useCat ? "AND category = ?" : ""}
       ORDER BY RANDOM()
       LIMIT ?`,
    )
    .all(...(useCat ? [guestId, category, DECK_PAGE] : [guestId, DECK_PAGE])) as { id: number; name: string; category: string; imageUrl: string }[];
  return rows.map(toDrink);
}

export function recordDrinkSwipe(guestId: number, drinkId: number, direction: Direction) {
  const db = getDb();
  const drink = db.prepare("SELECT id FROM drinks WHERE id = ?").get(drinkId);
  if (!drink) {
    const err = new Error("Drink not found");
    (err as Error & { status: number }).status = 404;
    throw err;
  }
  db.prepare(
    `INSERT INTO drink_swipes (guest_id, drink_id, direction, created_at)
     VALUES (?, ?, ?, datetime('now'))
     ON CONFLICT(guest_id, drink_id)
     DO UPDATE SET direction = excluded.direction, created_at = excluded.created_at`,
  ).run(guestId, drinkId, direction);
  return { remaining: drinkDeckFor(guestId).length };
}

export function undoDrinkSwipe(guestId: number) {
  const row = getDb()
    .prepare(
      `SELECT id FROM drink_swipes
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
  getDb().prepare("DELETE FROM drink_swipes WHERE id = ?").run(row.id);
  return { remaining: drinkDeckFor(guestId).length };
}

export function storedDrinkImage(id: number) {
  const row = getDb().prepare("SELECT image_url AS imageUrl FROM drinks WHERE id = ?").get(id) as { imageUrl: string } | undefined;
  return row?.imageUrl || "";
}

export async function fillDrinkImages(ids: number[]) {
  const unique = [...new Set(ids.filter((id) => id > 0))];
  if (!unique.length) return;
  const placeholders = unique.map(() => "?").join(",");
  const rows = getDb()
    .prepare(`SELECT id, name, image_url AS imageUrl FROM drinks WHERE id IN (${placeholders})`)
    .all(...unique) as { id: number; name: string; imageUrl: string }[];
  await Promise.all(
    rows
      .filter((row) => !row.imageUrl)
      .map(async (row) => {
        const url = await wikiFoodImage(row.name);
        if (url) getDb().prepare("UPDATE drinks SET image_url = ? WHERE id = ?").run(url, row.id);
      }),
  );
}

export async function resolveDrinkImage(name: string) {
  const key = name.trim();
  if (!key) return "";
  ensureDrinks();
  const row = getDb().prepare("SELECT id, image_url AS imageUrl FROM drinks WHERE name = ? COLLATE NOCASE").get(key) as
    | { id: number; imageUrl: string }
    | undefined;
  if (row?.imageUrl) return row.imageUrl;
  const url = await wikiFoodImage(key);
  if (url && row) getDb().prepare("UPDATE drinks SET image_url = ? WHERE id = ?").run(url, row.id);
  return url || "";
}

export async function enrichDrinkImages(limit = 40) {
  ensureDrinks();
  const rows = getDb()
    .prepare("SELECT id, name FROM drinks WHERE image_url = '' LIMIT ?")
    .all(limit) as { id: number; name: string }[];
  if (!rows.length) return 0;
  let filled = 0;
  for (const row of rows) {
    try {
      const url = await wikiFoodImage(row.name);
      if (url) {
        getDb().prepare("UPDATE drinks SET image_url = ? WHERE id = ?").run(url, row.id);
        filled += 1;
      }
    } catch (error) {
      console.error(`Drink image lookup failed for ${row.name}`, error);
    }
  }
  console.log(`Filled ${filled} drink images`);
  return filled;
}

export function drinkBoardData() {
  ensureDrinks();
  const db = getDb();
  const drinks = db.prepare("SELECT id, name, category, image_url AS imageUrl FROM drinks").all() as {
    id: number;
    name: string;
    category: string;
    imageUrl: string;
  }[];
  const swipes = db
    .prepare("SELECT drink_id AS recipeId, direction, created_at AS createdAt FROM drink_swipes")
    .all() as { recipeId: number; direction: "like" | "pass"; createdAt: string }[];
  const pops = computePopularity(swipes, drinks.map((d) => d.id));
  const voters = db
    .prepare(
      `SELECT s.drink_id AS drinkId, s.direction, g.display_name AS name
       FROM drink_swipes s JOIN guests g ON g.id = s.guest_id`,
    )
    .all() as { drinkId: number; direction: string; name: string }[];

  const names = new Map<number, { liked: string[]; passed: string[] }>();
  for (const v of voters) {
    const cur = names.get(v.drinkId) || { liked: [], passed: [] };
    if (v.direction === "like") cur.liked.push(v.name);
    else cur.passed.push(v.name);
    names.set(v.drinkId, cur);
  }

  const byId = new Map(drinks.map((d) => [d.id, d]));
  const rows = pops
    .map((p) => {
      const drink = byId.get(p.recipeId);
      if (!drink) return null;
      const who = names.get(p.recipeId) || { liked: [], passed: [] };
      return {
        id: drink.id,
        title: drink.name,
        imagePath: "",
        imageUrl: drink.imageUrl,
        cuisine: drink.category,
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
