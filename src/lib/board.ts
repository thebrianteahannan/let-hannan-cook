import { currentWeek, getDb } from "@/lib/db";
import { decodeHtml } from "@/lib/format";
import { isRecipeVoteMode, type VoteMode } from "@/lib/vote-mode-info";
import { computePopularity } from "@/lib/week-plan";

export function boardData(mode: VoteMode = "all") {
  const week = currentWeek();
  const db = getDb();
  const swipes = (
    isRecipeVoteMode(mode)
      ? db
          .prepare(
            "SELECT recipe_id AS recipeId, direction, created_at AS createdAt FROM mode_swipes WHERE week_id = ? AND mode = ?",
          )
          .all(week.id, mode)
      : db.prepare("SELECT recipe_id AS recipeId, direction, created_at AS createdAt FROM swipes WHERE week_id = ?").all(week.id)
  ) as { recipeId: number; direction: "like" | "pass"; createdAt: string }[];
  const voted = [...new Set(swipes.map((s) => s.recipeId))];
  if (!voted.length) return { week, most: [], least: [], mode };
  const placeholders = voted.map(() => "?").join(",");
  const recipes = db
    .prepare(
      `SELECT id, title, image_path AS imagePath, image_url AS imageUrl, cuisine FROM recipes WHERE id IN (${placeholders})`,
    )
    .all(...voted) as { id: number; title: string; imagePath: string; imageUrl: string; cuisine: string }[];
  const pops = computePopularity(swipes, recipes.map((r) => r.id));
  const voters = (
    isRecipeVoteMode(mode)
      ? db
          .prepare(
            `SELECT s.recipe_id AS recipeId, s.direction, g.display_name AS name
             FROM mode_swipes s JOIN guests g ON g.id = s.guest_id
             WHERE s.week_id = ? AND s.mode = ?`,
          )
          .all(week.id, mode)
      : db
          .prepare(
            `SELECT s.recipe_id AS recipeId, s.direction, g.display_name AS name
             FROM swipes s JOIN guests g ON g.id = s.guest_id
             WHERE s.week_id = ?`,
          )
          .all(week.id)
  ) as { recipeId: number; direction: string; name: string }[];

  const names = new Map<number, { liked: string[]; passed: string[] }>();
  for (const v of voters) {
    const cur = names.get(v.recipeId) || { liked: [], passed: [] };
    if (v.direction === "like") cur.liked.push(v.name);
    else cur.passed.push(v.name);
    names.set(v.recipeId, cur);
  }

  const byId = new Map(recipes.map((r) => [r.id, r]));
  const rows = pops
    .map((p) => {
      const recipe = byId.get(p.recipeId);
      if (!recipe) return null;
      const who = names.get(p.recipeId) || { liked: [], passed: [] };
      return {
        id: recipe.id,
        title: decodeHtml(recipe.title),
        imagePath: recipe.imagePath,
        imageUrl: recipe.imageUrl,
        cuisine: recipe.cuisine,
        likes: p.likes,
        passes: p.passes,
        ratio: p.ratio,
        lastLikeAt: p.lastLikeAt,
        likedBy: who.liked,
        passedBy: who.passed,
      };
    })
    .filter((r): r is NonNullable<typeof r> => Boolean(r));

  const scored = rows.filter((r) => r.likes + r.passes > 0);
  const most = [...scored].sort((a, b) => b.likes - a.likes || b.ratio - a.ratio || (b.lastLikeAt || "").localeCompare(a.lastLikeAt || ""));
  const least = [...scored].sort((a, b) => b.passes - a.passes || a.ratio - b.ratio || (a.lastLikeAt || "").localeCompare(b.lastLikeAt || ""));

  return { week, most, least, mode };
}

export function boardPopulated() {
  const week = currentWeek();
  const db = getDb();
  const n = (sql: string, ...params: unknown[]) => (db.prepare(sql).get(...params) as { n: number }).n > 0;
  return {
    recipes:
      n("SELECT COUNT(*) AS n FROM swipes WHERE week_id = ?", week.id) ||
      n("SELECT COUNT(*) AS n FROM mode_swipes WHERE week_id = ?", week.id),
    foods: n("SELECT COUNT(*) AS n FROM food_swipes"),
    snacks: n("SELECT COUNT(*) AS n FROM snack_swipes"),
    cuisines: n("SELECT COUNT(*) AS n FROM category_swipes"),
    drinks: n("SELECT COUNT(*) AS n FROM drink_swipes"),
    desserts: n("SELECT COUNT(*) AS n FROM dessert_swipes"),
    sauces: n("SELECT COUNT(*) AS n FROM sauce_swipes"),
  };
}
