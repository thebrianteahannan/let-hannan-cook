import type { CommonIngredient, PlanResult, Popularity, WeekPick } from "@/lib/types";

export const K = 10;
export const MIN_LIKES = 1;
export const COMMON_AT = 2;
export const W_POP = 0.45;
export const W_OVERLAP = 0.4;
export const W_EXTRA = 0.15;
export const DIVERSITY_PENALTY = 0.22;
export const BASKET_BONUS = 0.12;

export type GraphRecipe = {
  id: number;
  title: string;
  cuisine: string;
  protein: string;
  imagePath: string;
  ingredientIds: number[];
  ingredientNames: Map<number, string>;
};

export type SwipeRec = {
  recipeId: number;
  direction: "like" | "pass";
  createdAt: string;
};

function clamp01(n: number) {
  return Math.min(1, Math.max(0, n));
}

function normalize(values: number[]) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (max === min) return values.map(() => 1);
  return values.map((v) => (v - min) / (max - min));
}

export function computePopularity(swipes: SwipeRec[], recipeIds: number[]): Popularity[] {
  const byRecipe = new Map<number, { likes: number; passes: number; lastLikeAt: string | null }>();
  for (const id of recipeIds) byRecipe.set(id, { likes: 0, passes: 0, lastLikeAt: null });
  for (const swipe of swipes) {
    const cur = byRecipe.get(swipe.recipeId) || { likes: 0, passes: 0, lastLikeAt: null };
    if (swipe.direction === "like") {
      cur.likes += 1;
      if (!cur.lastLikeAt || swipe.createdAt > cur.lastLikeAt) cur.lastLikeAt = swipe.createdAt;
    } else {
      cur.passes += 1;
    }
    byRecipe.set(swipe.recipeId, cur);
  }
  return [...byRecipe.entries()]
    .map(([recipeId, v]) => {
      const ratio = v.likes / (v.likes + v.passes + 1);
      return {
        recipeId,
        likes: v.likes,
        passes: v.passes,
        ratio,
        pop: ratio * Math.log(1 + v.likes),
        lastLikeAt: v.lastLikeAt,
      };
    })
    .filter((p) => p.likes + p.passes > 0);
}

export function likedSet(pops: Popularity[], k = K, minLikes = MIN_LIKES): Popularity[] {
  const byPop = (a: Popularity, b: Popularity) => b.pop - a.pop || b.likes - a.likes;
  let picked = pops.filter((p) => p.likes >= minLikes && p.ratio >= 0.5).sort(byPop);
  if (picked.length < 3) {
    picked = pops.filter((p) => p.likes >= minLikes).sort(byPop);
  }
  if (picked.length < 3) {
    picked = pops.filter((p) => p.likes >= minLikes).sort((a, b) => b.likes - a.likes || b.ratio - a.ratio);
  }
  return picked.slice(0, k);
}

export function commonIngredients(likedIds: number[], recipes: GraphRecipe[], minFreq = COMMON_AT): CommonIngredient[] {
  const liked = new Set(likedIds);
  const freq = new Map<number, { name: string; freq: number }>();
  for (const recipe of recipes) {
    if (!liked.has(recipe.id)) continue;
    for (const id of new Set(recipe.ingredientIds)) {
      const cur = freq.get(id) || { name: recipe.ingredientNames.get(id) || String(id), freq: 0 };
      cur.freq += 1;
      freq.set(id, cur);
    }
  }
  const size = Math.max(likedIds.length, 1);
  return [...freq.entries()]
    .filter(([, v]) => v.freq >= minFreq)
    .map(([id, v]) => ({ id, name: v.name, freq: v.freq, weight: v.freq / size }))
    .sort((a, b) => b.weight - a.weight || a.name.localeCompare(b.name));
}

function scoreOne(recipe: GraphRecipe, pop: Popularity, common: CommonIngredient[]) {
  const commonIds = new Set(common.map((c) => c.id));
  const weights = new Map(common.map((c) => [c.id, c.weight]));
  const overlap = recipe.ingredientIds.filter((id) => commonIds.has(id)).reduce((sum, id) => sum + (weights.get(id) || 0), 0);
  const extra = new Set(recipe.ingredientIds.filter((id) => !commonIds.has(id))).size;
  return { overlap, extra, pop: pop.pop };
}

export function pickThree(
  liked: Popularity[],
  recipes: GraphRecipe[],
  common: CommonIngredient[],
): WeekPick[] {
  const byId = new Map(recipes.map((r) => [r.id, r]));
  const scored = liked
    .map((pop) => {
      const recipe = byId.get(pop.recipeId);
      if (!recipe || recipe.ingredientIds.length < 5) return null;
      const raw = scoreOne(recipe, pop, common);
      return { pop, recipe, raw };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  if (scored.length === 0) return [];

  const popN = normalize(scored.map((s) => s.raw.pop));
  const ovN = normalize(scored.map((s) => s.raw.overlap));
  const exN = normalize(scored.map((s) => s.raw.extra));
  const base = scored.map((s, i) => ({
    ...s,
    score: W_POP * popN[i] + W_OVERLAP * ovN[i] + W_EXTRA * (1 - exN[i]),
  }));

  const picks: typeof base = [];
  const remaining = [...base];
  while (picks.length < 3 && remaining.length) {
    remaining.sort((a, b) => adjusted(b, picks) - adjusted(a, picks));
    picks.push(remaining.shift()!);
  }
  return picks.map((p, i) => ({
    recipeId: p.recipe.id,
    title: p.recipe.title,
    rank: i + 1,
    score: adjusted(p, picks.slice(0, i)),
    reason: reasonFor(p, common, i),
    cuisine: p.recipe.cuisine,
    protein: p.recipe.protein,
    imagePath: p.recipe.imagePath,
    imageUrl: "",
  }));
}

function adjusted(candidate: { score: number; recipe: GraphRecipe }, picked: { recipe: GraphRecipe }[]) {
  let score = candidate.score;
  const basket = new Set(picked.flatMap((p) => p.recipe.ingredientIds));
  if (basket.size) {
    const overlap = candidate.recipe.ingredientIds.filter((id) => basket.has(id)).length;
    score += BASKET_BONUS * clamp01(overlap / Math.max(candidate.recipe.ingredientIds.length, 1));
  }
  if (picked.some((p) => p.recipe.cuisine === candidate.recipe.cuisine && p.recipe.protein === candidate.recipe.protein && candidate.recipe.protein)) {
    score -= DIVERSITY_PENALTY;
  }
  return score;
}

function reasonFor(p: { recipe: GraphRecipe; pop: Popularity; raw: { overlap: number } }, common: CommonIngredient[], index: number) {
  const names = common
    .filter((c) => p.recipe.ingredientIds.includes(c.id))
    .slice(0, 3)
    .map((c) => c.name);
  const share = names.length ? ` · shares ${names.join(", ")} with the loved set` : "";
  if (index === 0 && p.pop.likes > 0) return `#1 liked this week${share}`;
  return `House favorite${share}`;
}

export function planWeek(recipes: GraphRecipe[], swipes: SwipeRec[]): PlanResult {
  const pops = computePopularity(swipes, recipes.map((r) => r.id));
  const liked = likedSet(pops);
  const common = commonIngredients(
    liked.map((l) => l.recipeId),
    recipes,
  );
  if (liked.filter((l) => l.likes >= MIN_LIKES).length < 3) {
    return { ok: false, message: "Need at least three liked recipes before a trio can be made.", common };
  }
  const picks = pickThree(liked, recipes, common);
  if (picks.length < 3) {
    return { ok: false, message: "Need at least three liked recipes before a trio can be made.", common };
  }
  return { ok: true, common, picks };
}
