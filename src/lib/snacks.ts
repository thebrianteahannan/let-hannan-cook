import { getDb } from "@/lib/db";
import { wikiFoodImage } from "@/lib/providers/wiki-image";
import { SNACKS } from "@/lib/snack-catalog";
import { DECK_PAGE } from "@/lib/swipe";
import { computePopularity } from "@/lib/week-plan";
import type { Direction, FoodItem } from "@/lib/types";

export function ensureSnacks() {
  const db = getDb();
  const n = (db.prepare("SELECT COUNT(*) AS n FROM snacks").get() as { n: number }).n;
  if (n >= SNACKS.length) return;
  const insert = db.prepare("INSERT OR IGNORE INTO snacks (name, category) VALUES (?, ?)");
  for (const snack of SNACKS) insert.run(snack.name, snack.category);
}

function toSnack(row: { id: number; name: string; category: string; imageUrl?: string }): FoodItem {
  return { id: row.id, name: row.name, aisle: row.category, imageUrl: row.imageUrl || "" };
}

export function snackDeckFor(guestId: number, category?: string): FoodItem[] {
  ensureSnacks();
  const useCat = Boolean(category && category !== "All");
  const rows = getDb()
    .prepare(
      `SELECT id, name, category, image_url AS imageUrl FROM snacks
       WHERE id NOT IN (SELECT snack_id FROM snack_swipes WHERE guest_id = ?)
         ${useCat ? "AND category = ?" : ""}
       ORDER BY RANDOM()
       LIMIT ?`,
    )
    .all(...(useCat ? [guestId, category, DECK_PAGE] : [guestId, DECK_PAGE])) as { id: number; name: string; category: string; imageUrl: string }[];
  return rows.map(toSnack);
}

export function recordSnackSwipe(guestId: number, snackId: number, direction: Direction) {
  const db = getDb();
  const snack = db.prepare("SELECT id FROM snacks WHERE id = ?").get(snackId);
  if (!snack) {
    const err = new Error("Snack not found");
    (err as Error & { status: number }).status = 404;
    throw err;
  }
  db.prepare(
    `INSERT INTO snack_swipes (guest_id, snack_id, direction, created_at)
     VALUES (?, ?, ?, datetime('now'))
     ON CONFLICT(guest_id, snack_id)
     DO UPDATE SET direction = excluded.direction, created_at = excluded.created_at`,
  ).run(guestId, snackId, direction);
  return { remaining: snackDeckFor(guestId).length };
}

export function undoSnackSwipe(guestId: number) {
  const row = getDb()
    .prepare(
      `SELECT id FROM snack_swipes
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
  getDb().prepare("DELETE FROM snack_swipes WHERE id = ?").run(row.id);
  return { remaining: snackDeckFor(guestId).length };
}

export function storedSnackImage(id: number) {
  const row = getDb().prepare("SELECT image_url AS imageUrl FROM snacks WHERE id = ?").get(id) as { imageUrl: string } | undefined;
  return row?.imageUrl || "";
}

export async function fillSnackImages(ids: number[]) {
  const unique = [...new Set(ids.filter((id) => id > 0))];
  if (!unique.length) return;
  const placeholders = unique.map(() => "?").join(",");
  const rows = getDb()
    .prepare(`SELECT id, name, image_url AS imageUrl FROM snacks WHERE id IN (${placeholders})`)
    .all(...unique) as { id: number; name: string; imageUrl: string }[];
  await Promise.all(
    rows
      .filter((row) => !row.imageUrl)
      .map(async (row) => {
        const url = await wikiFoodImage(row.name);
        if (url) getDb().prepare("UPDATE snacks SET image_url = ? WHERE id = ?").run(url, row.id);
      }),
  );
}

export async function resolveSnackImage(name: string) {
  const key = name.trim();
  if (!key) return "";
  ensureSnacks();
  const row = getDb().prepare("SELECT id, image_url AS imageUrl FROM snacks WHERE name = ? COLLATE NOCASE").get(key) as
    | { id: number; imageUrl: string }
    | undefined;
  if (row?.imageUrl) return row.imageUrl;
  const url = await wikiFoodImage(key);
  if (url && row) getDb().prepare("UPDATE snacks SET image_url = ? WHERE id = ?").run(url, row.id);
  return url || "";
}

export async function enrichSnackImages(limit = 40) {
  ensureSnacks();
  const rows = getDb()
    .prepare("SELECT id, name FROM snacks WHERE image_url = '' LIMIT ?")
    .all(limit) as { id: number; name: string }[];
  if (!rows.length) return 0;
  let filled = 0;
  for (const row of rows) {
    try {
      const url = await wikiFoodImage(row.name);
      if (url) {
        getDb().prepare("UPDATE snacks SET image_url = ? WHERE id = ?").run(url, row.id);
        filled += 1;
      }
    } catch (error) {
      console.error(`Snack image lookup failed for ${row.name}`, error);
    }
  }
  console.log(`Filled ${filled} snack images`);
  return filled;
}

export function snackBoardData() {
  ensureSnacks();
  const db = getDb();
  const snacks = db.prepare("SELECT id, name, category, image_url AS imageUrl FROM snacks").all() as {
    id: number;
    name: string;
    category: string;
    imageUrl: string;
  }[];
  const swipes = db
    .prepare("SELECT snack_id AS recipeId, direction, created_at AS createdAt FROM snack_swipes")
    .all() as { recipeId: number; direction: "like" | "pass"; createdAt: string }[];
  const pops = computePopularity(swipes, snacks.map((s) => s.id));
  const voters = db
    .prepare(
      `SELECT s.snack_id AS snackId, s.direction, g.display_name AS name
       FROM snack_swipes s JOIN guests g ON g.id = s.guest_id`,
    )
    .all() as { snackId: number; direction: string; name: string }[];

  const names = new Map<number, { liked: string[]; passed: string[] }>();
  for (const v of voters) {
    const cur = names.get(v.snackId) || { liked: [], passed: [] };
    if (v.direction === "like") cur.liked.push(v.name);
    else cur.passed.push(v.name);
    names.set(v.snackId, cur);
  }

  const byId = new Map(snacks.map((s) => [s.id, s]));
  const rows = pops
    .map((p) => {
      const snack = byId.get(p.recipeId);
      if (!snack) return null;
      const who = names.get(p.recipeId) || { liked: [], passed: [] };
      return {
        id: snack.id,
        title: snack.name,
        imagePath: "",
        imageUrl: snack.imageUrl,
        cuisine: snack.category,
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
