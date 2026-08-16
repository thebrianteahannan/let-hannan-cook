import { recipeAllergyNow } from "@/lib/allergies";
import { currentWeek, getDb } from "@/lib/db";
import { listInterestedRecipes } from "@/lib/interested";
import { matchPantryRecipes } from "@/lib/pantry";
import { latestPantryItems } from "@/lib/pantry-store";
import { RECIPE_SELECT, toCard, type RecipeRow } from "@/lib/recipes";
import { deckFor } from "@/lib/swipe";
import type { Direction, RecipeCard } from "@/lib/types";
import { isRecipeVoteMode, isVoteMode, remainingIds, type RecipeVoteMode, type VoteMode } from "@/lib/vote-mode-info";

export type { RecipeVoteMode, VoteMode };
export { isRecipeVoteMode, isVoteMode, remainingIds, VOTE_MODE_INFO, VOTE_MODES } from "@/lib/vote-mode-info";

function setting(key: string, fallback: string) {
  const row = getDb().prepare("SELECT value FROM house_settings WHERE key = ?").get(key) as { value: string } | undefined;
  return row?.value ?? fallback;
}

export function getVoteMode(): VoteMode {
  const raw = setting("vote_mode", "all");
  return isVoteMode(raw) ? raw : "all";
}

export function setVoteMode(mode: VoteMode) {
  getDb()
    .prepare(
      `INSERT INTO house_settings (key, value) VALUES ('vote_mode', ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    )
    .run(mode);
  return mode;
}

function cardsInOrder(ids: number[]): RecipeCard[] {
  if (!ids.length) return [];
  const rows = getDb()
    .prepare(`SELECT ${RECIPE_SELECT} FROM recipes WHERE active = 1 AND id IN (${ids.map(() => "?").join(",")})`)
    .all(...ids) as RecipeRow[];
  const byId = new Map(rows.map((row) => [row.id, toCard(row)]));
  return ids.map((id) => byId.get(id)).filter((row): row is RecipeCard => Boolean(row));
}

export function modeRecipeIds(viewerId: number, mode: RecipeVoteMode): number[] {
  if (mode === "available") {
    const pantry = latestPantryItems(viewerId);
    const skip = (title: string, ings: string[]) => Boolean(recipeAllergyNow(title, ings));
    const meals = matchPantryRecipes(pantry, "meal", skip);
    const sauces = matchPantryRecipes(pantry, "sauce", skip);
    return [...new Set([...meals, ...sauces].map((row) => row.id))];
  }
  if (mode === "cooking") {
    return [...new Set(listInterestedRecipes(viewerId).filter((row) => !row.allergy).map((row) => row.id))];
  }
  return (
    getDb()
      .prepare(
        `SELECT recipe_id AS id FROM museum_recipes
         GROUP BY recipe_id
         ORDER BY MIN(CASE WHEN rank > 0 THEN rank ELSE 99999 END), MAX(created_at) DESC`,
      )
      .all() as { id: number }[]
  ).map((row) => row.id);
}

function votedInMode(guestId: number, mode: RecipeVoteMode) {
  const week = currentWeek();
  return (
    getDb()
      .prepare("SELECT recipe_id AS id FROM mode_swipes WHERE guest_id = ? AND week_id = ? AND mode = ?")
      .all(guestId, week.id, mode) as { id: number }[]
  ).map((row) => row.id);
}

export function modeDeck(guestId: number, mode: VoteMode, feed?: string): RecipeCard[] {
  if (mode === "all") return deckFor(guestId, feed);
  return cardsInOrder(remainingIds(modeRecipeIds(guestId, mode), votedInMode(guestId, mode)));
}

export function modeCounts(viewerId: number) {
  return {
    available: modeRecipeIds(viewerId, "available").length,
    cooking: modeRecipeIds(viewerId, "cooking").length,
    cooked: modeRecipeIds(viewerId, "cooked").length,
  };
}

function notAllowed(message: string, status = 400) {
  const err = new Error(message);
  (err as Error & { status: number }).status = status;
  return err;
}

export function recordModeSwipe(guestId: number, recipeId: number, direction: Direction, mode: RecipeVoteMode) {
  const week = currentWeek();
  const db = getDb();
  const recipe = db.prepare("SELECT id FROM recipes WHERE id = ? AND active = 1").get(recipeId);
  if (!recipe) {
    const err = new Error("Recipe not found");
    (err as Error & { status: number }).status = 404;
    throw err;
  }
  const existing = db
    .prepare("SELECT id FROM mode_swipes WHERE guest_id = ? AND recipe_id = ? AND week_id = ? AND mode = ?")
    .get(guestId, recipeId, week.id, mode);
  if (!existing && !modeRecipeIds(guestId, mode).includes(recipeId)) {
    throw notAllowed("That recipe is not in this vote");
  }
  db.prepare(
    `INSERT INTO mode_swipes (guest_id, recipe_id, week_id, mode, direction, created_at)
     VALUES (?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(guest_id, recipe_id, week_id, mode)
     DO UPDATE SET direction = excluded.direction, created_at = excluded.created_at`,
  ).run(guestId, recipeId, week.id, mode, direction);
  return { remaining: modeDeck(guestId, mode).length, mode };
}

export function undoModeSwipe(guestId: number, mode: RecipeVoteMode) {
  const week = currentWeek();
  const row = getDb()
    .prepare(
      `SELECT id FROM mode_swipes
       WHERE guest_id = ? AND week_id = ? AND mode = ?
         AND created_at >= datetime('now', '-10 seconds')
       ORDER BY id DESC LIMIT 1`,
    )
    .get(guestId, week.id, mode) as { id: number } | undefined;
  if (!row) throw notAllowed("Nothing to undo");
  getDb().prepare("DELETE FROM mode_swipes WHERE id = ?").run(row.id);
  return { remaining: modeDeck(guestId, mode).length, mode };
}

export function listMyModeVotes(guestId: number, mode: RecipeVoteMode) {
  const week = currentWeek();
  return getDb()
    .prepare(
      `SELECT r.id, r.title, r.cuisine AS category, r.image_url AS imageUrl, s.direction
       FROM mode_swipes s JOIN recipes r ON r.id = s.recipe_id
       WHERE s.guest_id = ? AND s.week_id = ? AND s.mode = ? AND r.active = 1
       ORDER BY s.created_at DESC`,
    )
    .all(guestId, week.id, mode) as { id: number; title: string; category: string; imageUrl: string; direction: Direction }[];
}
