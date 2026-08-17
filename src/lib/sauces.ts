import { getDb } from "@/lib/db";
import { SAUCES } from "@/lib/sauce-catalog";
import { lookupSaucePhoto, sauceImageFits } from "@/lib/sauce-photo";
import { DECK_PAGE } from "@/lib/swipe";
import { computePopularity } from "@/lib/week-plan";
import type { Direction, FoodItem } from "@/lib/types";

const g = globalThis as typeof globalThis & { __lhcSaucePhotos?: boolean };

export function ensureSauces() {
  const db = getDb();
  const n = (db.prepare("SELECT COUNT(*) AS n FROM sauces").get() as { n: number }).n;
  if (n < SAUCES.length) {
    const insert = db.prepare("INSERT OR IGNORE INTO sauces (name, category) VALUES (?, ?)");
    for (const sauce of SAUCES) insert.run(sauce.name, sauce.category);
  }
  if (g.__lhcSaucePhotos) return;
  g.__lhcSaucePhotos = true;
  const rows = db.prepare("SELECT id, name, image_url AS imageUrl FROM sauces").all() as { id: number; name: string; imageUrl: string }[];
  const update = db.prepare("UPDATE sauces SET image_url = ? WHERE id = ?");
  for (const row of rows) {
    if (row.imageUrl && !sauceImageFits(row.name, row.imageUrl)) update.run("", row.id);
  }
}

function toSauce(row: { id: number; name: string; category: string; imageUrl?: string }): FoodItem {
  return { id: row.id, name: row.name, aisle: row.category, imageUrl: row.imageUrl || "" };
}

export function sauceDeckFor(guestId: number, category?: string): FoodItem[] {
  ensureSauces();
  const useCat = Boolean(category && category !== "All");
  const rows = getDb()
    .prepare(
      `SELECT id, name, category, image_url AS imageUrl FROM sauces
       WHERE id NOT IN (SELECT sauce_id FROM sauce_swipes WHERE guest_id = ?)
         ${useCat ? "AND category = ?" : ""}
       ORDER BY RANDOM()
       LIMIT ?`,
    )
    .all(...(useCat ? [guestId, category, DECK_PAGE] : [guestId, DECK_PAGE])) as { id: number; name: string; category: string; imageUrl: string }[];
  return rows.map(toSauce);
}

export function recordSauceSwipe(guestId: number, sauceId: number, direction: Direction) {
  const db = getDb();
  const sauce = db.prepare("SELECT id FROM sauces WHERE id = ?").get(sauceId);
  if (!sauce) {
    const err = new Error("Sauce not found");
    (err as Error & { status: number }).status = 404;
    throw err;
  }
  db.prepare(
    `INSERT INTO sauce_swipes (guest_id, sauce_id, direction, created_at)
     VALUES (?, ?, ?, datetime('now'))
     ON CONFLICT(guest_id, sauce_id)
     DO UPDATE SET direction = excluded.direction, created_at = excluded.created_at`,
  ).run(guestId, sauceId, direction);
  return { remaining: sauceDeckFor(guestId).length };
}

export function undoSauceSwipe(guestId: number) {
  const row = getDb()
    .prepare(
      `SELECT id FROM sauce_swipes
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
  getDb().prepare("DELETE FROM sauce_swipes WHERE id = ?").run(row.id);
  return { remaining: sauceDeckFor(guestId).length };
}

export function storedSauceImage(id: number) {
  const row = getDb().prepare("SELECT image_url AS imageUrl FROM sauces WHERE id = ?").get(id) as { imageUrl: string } | undefined;
  return row?.imageUrl || "";
}

export async function fillSauceImages(ids: number[]) {
  const unique = [...new Set(ids.filter((id) => id > 0))];
  if (!unique.length) return;
  const placeholders = unique.map(() => "?").join(",");
  const rows = getDb()
    .prepare(`SELECT id, name, image_url AS imageUrl FROM sauces WHERE id IN (${placeholders})`)
    .all(...unique) as { id: number; name: string; imageUrl: string }[];
  await Promise.all(
    rows
      .filter((row) => !row.imageUrl)
      .map(async (row) => {
        const url = await lookupSaucePhoto(row.name);
        if (url) getDb().prepare("UPDATE sauces SET image_url = ? WHERE id = ?").run(url, row.id);
      }),
  );
}

export async function resolveSauceImage(name: string) {
  const key = name.trim();
  if (!key) return "";
  ensureSauces();
  const row = getDb().prepare("SELECT id, image_url AS imageUrl FROM sauces WHERE name = ? COLLATE NOCASE").get(key) as
    | { id: number; imageUrl: string }
    | undefined;
  if (row?.imageUrl) return row.imageUrl;
  const url = await lookupSaucePhoto(key);
  if (url && row) getDb().prepare("UPDATE sauces SET image_url = ? WHERE id = ?").run(url, row.id);
  return url || "";
}

export async function enrichSauceImages(limit = 40) {
  ensureSauces();
  const rows = getDb()
    .prepare("SELECT id, name FROM sauces WHERE image_url = '' LIMIT ?")
    .all(limit) as { id: number; name: string }[];
  if (!rows.length) return 0;
  let filled = 0;
  for (const row of rows) {
    try {
      const url = await lookupSaucePhoto(row.name);
      if (url) {
        getDb().prepare("UPDATE sauces SET image_url = ? WHERE id = ?").run(url, row.id);
        filled += 1;
      }
    } catch (error) {
      console.error(`Sauce image lookup failed for ${row.name}`, error);
    }
  }
  console.log(`Filled ${filled} sauce images`);
  return filled;
}

export function sauceBoardData() {
  ensureSauces();
  const db = getDb();
  const sauces = db.prepare("SELECT id, name, category, image_url AS imageUrl FROM sauces").all() as {
    id: number;
    name: string;
    category: string;
    imageUrl: string;
  }[];
  const swipes = db
    .prepare("SELECT sauce_id AS recipeId, direction, created_at AS createdAt FROM sauce_swipes")
    .all() as { recipeId: number; direction: "like" | "pass"; createdAt: string }[];
  const pops = computePopularity(swipes, sauces.map((d) => d.id));
  const voters = db
    .prepare(
      `SELECT s.sauce_id AS sauceId, s.direction, g.display_name AS name
       FROM sauce_swipes s JOIN guests g ON g.id = s.guest_id`,
    )
    .all() as { sauceId: number; direction: string; name: string }[];

  const names = new Map<number, { liked: string[]; passed: string[] }>();
  for (const v of voters) {
    const cur = names.get(v.sauceId) || { liked: [], passed: [] };
    if (v.direction === "like") cur.liked.push(v.name);
    else cur.passed.push(v.name);
    names.set(v.sauceId, cur);
  }

  const byId = new Map(sauces.map((d) => [d.id, d]));
  const rows = pops
    .map((p) => {
      const sauce = byId.get(p.recipeId);
      if (!sauce) return null;
      const who = names.get(p.recipeId) || { liked: [], passed: [] };
      return {
        id: sauce.id,
        title: sauce.name,
        imagePath: "",
        imageUrl: sauce.imageUrl,
        cuisine: sauce.category,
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
