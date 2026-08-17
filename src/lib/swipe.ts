import { currentWeek, getDb } from "@/lib/db";
import { toCards, type RecipeRow } from "@/lib/recipes";
import type { Direction, RecipeCard } from "@/lib/types";

const COLS = `r.id, r.title, r.summary, r.instructions, r.image_path, r.image_url, r.source_name, r.source_url, r.feed_name, r.cook_time_min, r.servings, r.cuisine, r.protein`;
const WHERE = `r.active = 1
         AND COALESCE(r.parent_id, 0) = 0
         AND r.id NOT IN (
           SELECT recipe_id FROM swipes WHERE guest_id = ? AND week_id = ?
         )`;
export const DECK_PAGE = 6;

export function deckFor(guestId: number, feed?: string, limit = DECK_PAGE): RecipeCard[] {
  const week = currentWeek();
  const useFeed = Boolean(feed && feed !== "All");
  const rows = getDb()
    .prepare(
      `SELECT ${COLS}
       FROM recipes r
       WHERE ${WHERE}
         ${useFeed ? "AND r.feed_name = ?" : ""}
       ORDER BY r.id
       LIMIT ?`,
    )
    .all(...(useFeed ? [guestId, week.id, feed, limit] : [guestId, week.id, limit])) as RecipeRow[];
  return toCards(rows);
}

export function deckCount(guestId: number, feed?: string) {
  const week = currentWeek();
  const useFeed = Boolean(feed && feed !== "All");
  const row = getDb()
    .prepare(
      `SELECT COUNT(*) AS n FROM recipes r
       WHERE ${WHERE}
         ${useFeed ? "AND r.feed_name = ?" : ""}`,
    )
    .get(...(useFeed ? [guestId, week.id, feed] : [guestId, week.id])) as { n: number };
  return row.n;
}

export function recordSwipe(guestId: number, recipeId: number, direction: Direction) {
  const week = currentWeek();
  const db = getDb();
  const recipe = db.prepare("SELECT id FROM recipes WHERE id = ? AND active = 1").get(recipeId);
  if (!recipe) {
    const err = new Error("Recipe not found");
    (err as Error & { status: number }).status = 404;
    throw err;
  }
  db.prepare(
    `INSERT INTO swipes (guest_id, recipe_id, week_id, direction, created_at)
     VALUES (?, ?, ?, ?, datetime('now'))
     ON CONFLICT(guest_id, recipe_id, week_id)
     DO UPDATE SET direction = excluded.direction, created_at = excluded.created_at`,
  ).run(guestId, recipeId, week.id, direction);
  return { remaining: deckCount(guestId) };
}

export function undoSwipe(guestId: number) {
  const week = currentWeek();
  const row = getDb()
    .prepare(
      `SELECT id FROM swipes
       WHERE guest_id = ? AND week_id = ?
         AND created_at >= datetime('now', '-10 seconds')
       ORDER BY id DESC LIMIT 1`,
    )
    .get(guestId, week.id) as { id: number } | undefined;
  if (!row) {
    const err = new Error("Nothing to undo");
    (err as Error & { status: number }).status = 400;
    throw err;
  }
  getDb().prepare("DELETE FROM swipes WHERE id = ?").run(row.id);
  return { remaining: deckCount(guestId) };
}
