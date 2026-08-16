import { currentWeek, getDb } from "@/lib/db";
import type { Direction } from "@/lib/types";
import { isRecipeVoteMode, listMyModeVotes } from "@/lib/vote-mode";

export type VoteKind = "recipes" | "foods" | "snacks" | "cuisines" | "drinks" | "desserts" | "sauces";

export type MyVote = {
  id: number;
  title: string;
  category: string;
  imageUrl: string;
  direction: Direction;
};

export const VOTE_KINDS: VoteKind[] = ["recipes", "foods", "snacks", "cuisines", "drinks", "desserts", "sauces"];

export const VOTE_KIND_LABEL: Record<VoteKind, string> = {
  recipes: "Recipes",
  foods: "Foods",
  snacks: "Snacks",
  cuisines: "Cuisines",
  drinks: "Drinks",
  desserts: "Desserts",
  sauces: "Sauces",
};

const KINDS = new Set<VoteKind>(VOTE_KINDS);

export function isVoteKind(value: string): value is VoteKind {
  return KINDS.has(value as VoteKind);
}

export function listMyVotes(guestId: number, kind: VoteKind, mode = "all"): MyVote[] {
  const db = getDb();
  if (kind === "recipes" && isRecipeVoteMode(mode)) return listMyModeVotes(guestId, mode);
  if (kind === "recipes") {
    const week = currentWeek();
    return db
      .prepare(
        `SELECT r.id, r.title, r.cuisine AS category, r.image_url AS imageUrl, s.direction
         FROM swipes s JOIN recipes r ON r.id = s.recipe_id
         WHERE s.guest_id = ? AND s.week_id = ? AND r.active = 1
         ORDER BY s.created_at DESC`,
      )
      .all(guestId, week.id) as MyVote[];
  }
  if (kind === "foods") {
    return db
      .prepare(
        `SELECT i.id, i.name AS title, i.aisle AS category, i.image_url AS imageUrl, s.direction
         FROM food_swipes s JOIN ingredients i ON i.id = s.ingredient_id
         WHERE s.guest_id = ?
         ORDER BY s.created_at DESC`,
      )
      .all(guestId) as MyVote[];
  }
  if (kind === "snacks") {
    return db
      .prepare(
        `SELECT n.id, n.name AS title, n.category, n.image_url AS imageUrl, s.direction
         FROM snack_swipes s JOIN snacks n ON n.id = s.snack_id
         WHERE s.guest_id = ?
         ORDER BY s.created_at DESC`,
      )
      .all(guestId) as MyVote[];
  }
  if (kind === "cuisines") {
    return db
      .prepare(
        `SELECT c.id, c.name AS title, 'cuisine' AS category, c.image_url AS imageUrl, s.direction
         FROM category_swipes s JOIN recipe_categories c ON c.id = s.category_id
         WHERE s.guest_id = ?
         ORDER BY s.created_at DESC`,
      )
      .all(guestId) as MyVote[];
  }
  if (kind === "drinks") {
    return db
      .prepare(
        `SELECT d.id, d.name AS title, d.category, d.image_url AS imageUrl, s.direction
         FROM drink_swipes s JOIN drinks d ON d.id = s.drink_id
         WHERE s.guest_id = ?
         ORDER BY s.created_at DESC`,
      )
      .all(guestId) as MyVote[];
  }
  if (kind === "sauces") {
    return db
      .prepare(
        `SELECT d.id, d.name AS title, d.category, d.image_url AS imageUrl, s.direction
         FROM sauce_swipes s JOIN sauces d ON d.id = s.sauce_id
         WHERE s.guest_id = ?
         ORDER BY s.created_at DESC`,
      )
      .all(guestId) as MyVote[];
  }
  return db
    .prepare(
      `SELECT d.id, d.name AS title, d.category, d.image_url AS imageUrl, s.direction
       FROM dessert_swipes s JOIN desserts d ON d.id = s.dessert_id
       WHERE s.guest_id = ?
       ORDER BY s.created_at DESC`,
    )
    .all(guestId) as MyVote[];
}

export type LikeGroup = { kind: VoteKind; label: string; items: MyVote[] };

export function listMyLikes(guestId: number): LikeGroup[] {
  return VOTE_KINDS.map((kind) => ({
    kind,
    label: VOTE_KIND_LABEL[kind],
    items: listMyVotes(guestId, kind).filter((row) => row.direction === "like").slice(0, 16),
  })).filter((row) => row.items.length);
}
