import { getDb } from "@/lib/db";
import { DESSERTS } from "@/lib/dessert-catalog";
import { lookupDishPhoto } from "@/lib/dish-photo";
import { titleFitsPhoto } from "@/lib/photo-fit";
import { DECK_PAGE } from "@/lib/swipe";
import { computePopularity } from "@/lib/week-plan";
import type { Direction, FoodItem } from "@/lib/types";

const g = globalThis as typeof globalThis & { __lhcDessertPhotos?: boolean };

export function ensureDesserts() {
  const db = getDb();
  const n = (db.prepare("SELECT COUNT(*) AS n FROM desserts").get() as { n: number }).n;
  if (n < DESSERTS.length) {
    const insert = db.prepare("INSERT OR IGNORE INTO desserts (name, category) VALUES (?, ?)");
    for (const dessert of DESSERTS) insert.run(dessert.name, dessert.category);
  }
  if (g.__lhcDessertPhotos) return;
  g.__lhcDessertPhotos = true;
  const recipes = db
    .prepare("SELECT title, image_url AS imageUrl FROM recipes WHERE active = 1 AND image_url != ''")
    .all() as { title: string; imageUrl: string }[];
  const byTitle = new Map(recipes.map((row) => [row.title.toLowerCase(), row.imageUrl]));
  const update = db.prepare("UPDATE desserts SET image_url = ? WHERE id = ?");
  const desserts = db.prepare("SELECT id, name, image_url AS imageUrl FROM desserts").all() as { id: number; name: string; imageUrl: string }[];
  for (const row of desserts) {
    if (row.imageUrl && !titleFitsPhoto(row.name, row.imageUrl)) {
      update.run("", row.id);
      row.imageUrl = "";
    }
    if (row.imageUrl) continue;
    const local = byTitle.get(row.name.toLowerCase()) || "";
    if (local) update.run(local, row.id);
  }
}

function toDessert(row: { id: number; name: string; category: string; imageUrl?: string }): FoodItem {
  return { id: row.id, name: row.name, aisle: row.category, imageUrl: row.imageUrl || "" };
}

export function dessertDeckFor(guestId: number, category?: string): FoodItem[] {
  ensureDesserts();
  const useCat = Boolean(category && category !== "All");
  const rows = getDb()
    .prepare(
      `SELECT id, name, category, image_url AS imageUrl FROM desserts
       WHERE id NOT IN (SELECT dessert_id FROM dessert_swipes WHERE guest_id = ?)
         ${useCat ? "AND category = ?" : ""}
       ORDER BY RANDOM()
       LIMIT ?`,
    )
    .all(...(useCat ? [guestId, category, DECK_PAGE] : [guestId, DECK_PAGE])) as { id: number; name: string; category: string; imageUrl: string }[];
  return rows.map(toDessert);
}

export function recordDessertSwipe(guestId: number, dessertId: number, direction: Direction) {
  const db = getDb();
  const dessert = db.prepare("SELECT id FROM desserts WHERE id = ?").get(dessertId);
  if (!dessert) {
    const err = new Error("Dessert not found");
    (err as Error & { status: number }).status = 404;
    throw err;
  }
  db.prepare(
    `INSERT INTO dessert_swipes (guest_id, dessert_id, direction, created_at)
     VALUES (?, ?, ?, datetime('now'))
     ON CONFLICT(guest_id, dessert_id)
     DO UPDATE SET direction = excluded.direction, created_at = excluded.created_at`,
  ).run(guestId, dessertId, direction);
  return { remaining: dessertDeckFor(guestId).length };
}

export function undoDessertSwipe(guestId: number) {
  const row = getDb()
    .prepare(
      `SELECT id FROM dessert_swipes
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
  getDb().prepare("DELETE FROM dessert_swipes WHERE id = ?").run(row.id);
  return { remaining: dessertDeckFor(guestId).length };
}

export function storedDessertImage(id: number) {
  const row = getDb().prepare("SELECT image_url AS imageUrl FROM desserts WHERE id = ?").get(id) as { imageUrl: string } | undefined;
  return row?.imageUrl || "";
}

export async function fillDessertImages(ids: number[]) {
  const unique = [...new Set(ids.filter((id) => id > 0))];
  if (!unique.length) return;
  const placeholders = unique.map(() => "?").join(",");
  const rows = getDb()
    .prepare(`SELECT id, name, image_url AS imageUrl FROM desserts WHERE id IN (${placeholders})`)
    .all(...unique) as { id: number; name: string; imageUrl: string }[];
  await Promise.all(
    rows
      .filter((row) => !row.imageUrl)
      .map(async (row) => {
        const url = await lookupDishPhoto(row.name);
        if (url) getDb().prepare("UPDATE desserts SET image_url = ? WHERE id = ?").run(url, row.id);
      }),
  );
}

export async function resolveDessertImage(name: string) {
  const key = name.trim();
  if (!key) return "";
  ensureDesserts();
  const row = getDb().prepare("SELECT id, image_url AS imageUrl FROM desserts WHERE name = ? COLLATE NOCASE").get(key) as
    | { id: number; imageUrl: string }
    | undefined;
  if (row?.imageUrl) return row.imageUrl;
  const url = await lookupDishPhoto(key);
  if (url && row) getDb().prepare("UPDATE desserts SET image_url = ? WHERE id = ?").run(url, row.id);
  return url || "";
}

export async function enrichDessertImages(limit = 80) {
  ensureDesserts();
  const rows = getDb()
    .prepare("SELECT id, name FROM desserts WHERE image_url = '' LIMIT ?")
    .all(limit) as { id: number; name: string }[];
  if (!rows.length) return 0;
  let filled = 0;
  for (const row of rows) {
    try {
      const url = await lookupDishPhoto(row.name);
      if (url) {
        getDb().prepare("UPDATE desserts SET image_url = ? WHERE id = ?").run(url, row.id);
        filled += 1;
      }
    } catch (error) {
      console.error(`Dessert image lookup failed for ${row.name}`, error);
    }
  }
  console.log(`Filled ${filled} dessert images`);
  return filled;
}

export function dessertBoardData() {
  ensureDesserts();
  const db = getDb();
  const desserts = db.prepare("SELECT id, name, category, image_url AS imageUrl FROM desserts").all() as {
    id: number;
    name: string;
    category: string;
    imageUrl: string;
  }[];
  const swipes = db
    .prepare("SELECT dessert_id AS recipeId, direction, created_at AS createdAt FROM dessert_swipes")
    .all() as { recipeId: number; direction: "like" | "pass"; createdAt: string }[];
  const pops = computePopularity(swipes, desserts.map((d) => d.id));
  const voters = db
    .prepare(
      `SELECT s.dessert_id AS dessertId, s.direction, g.display_name AS name
       FROM dessert_swipes s JOIN guests g ON g.id = s.guest_id`,
    )
    .all() as { dessertId: number; direction: string; name: string }[];

  const names = new Map<number, { liked: string[]; passed: string[] }>();
  for (const v of voters) {
    const cur = names.get(v.dessertId) || { liked: [], passed: [] };
    if (v.direction === "like") cur.liked.push(v.name);
    else cur.passed.push(v.name);
    names.set(v.dessertId, cur);
  }

  const byId = new Map(desserts.map((d) => [d.id, d]));
  const rows = pops
    .map((p) => {
      const dessert = byId.get(p.recipeId);
      if (!dessert) return null;
      const who = names.get(p.recipeId) || { liked: [], passed: [] };
      return {
        id: dessert.id,
        title: dessert.name,
        imagePath: "",
        imageUrl: dessert.imageUrl,
        cuisine: dessert.category,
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
