import { currentWeek, getDb } from "@/lib/db";
import { recipeGraph } from "@/lib/recipes";
import { shoppingList } from "@/lib/shopping-list";
import { commonIngredients, computePopularity, likedSet, planWeek } from "@/lib/week-plan";
import type { WeekPick } from "@/lib/types";

export function weekPayload() {
  const week = currentWeek();
  const db = getDb();
  const graph = recipeGraph();
  const swipes = db
    .prepare("SELECT recipe_id AS recipeId, direction, created_at AS createdAt FROM swipes WHERE week_id = ?")
    .all(week.id) as { recipeId: number; direction: "like" | "pass"; createdAt: string }[];
  const pops = computePopularity(swipes, graph.map((r) => r.id));
  const liked = likedSet(pops);
  const common = commonIngredients(liked.map((l) => l.recipeId), graph);
  const stored = db
    .prepare(
      `SELECT wp.recipe_id AS recipeId, r.title, wp.rank, wp.score, wp.reason, r.cuisine, r.protein, r.image_path AS imagePath, r.image_url AS imageUrl
       FROM weekly_picks wp JOIN recipes r ON r.id = wp.recipe_id
       WHERE wp.week_id = ?
       ORDER BY wp.rank`,
    )
    .all(week.id) as WeekPick[];
  return {
    week,
    common,
    picks: stored,
    list: shoppingList(stored.map((p) => p.recipeId)),
  };
}

export function generateWeek() {
  const week = currentWeek();
  const db = getDb();
  const graph = recipeGraph();
  const swipes = db
    .prepare("SELECT recipe_id AS recipeId, direction, created_at AS createdAt FROM swipes WHERE week_id = ?")
    .all(week.id) as { recipeId: number; direction: "like" | "pass"; createdAt: string }[];
  const plan = planWeek(graph, swipes);
  if (!plan.ok) return plan;
  const tx = db.transaction(() => {
    db.prepare("DELETE FROM weekly_picks WHERE week_id = ?").run(week.id);
    const insert = db.prepare("INSERT INTO weekly_picks (week_id, recipe_id, rank, score, reason) VALUES (?, ?, ?, ?, ?)");
    for (const pick of plan.picks) {
      insert.run(week.id, pick.recipeId, pick.rank, pick.score, pick.reason);
    }
    db.prepare("UPDATE weeks SET status = 'locked' WHERE id = ?").run(week.id);
  });
  tx();
  return weekPayload();
}

export function newWeek() {
  const db = getDb();
  const tx = db.transaction(() => {
    db.prepare("UPDATE weeks SET status = 'archived' WHERE status IN ('open', 'locked')").run();
    db.prepare("INSERT INTO weeks (starts_on, status) VALUES (?, 'open')").run(new Date().toISOString().slice(0, 10));
  });
  tx();
  return weekPayload();
}
