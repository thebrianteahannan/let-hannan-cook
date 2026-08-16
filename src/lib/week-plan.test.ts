import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { commonIngredients, likedSet, planWeek, type GraphRecipe, type SwipeRec } from "./week-plan";

const nameIds = new Map<string, number>();

function recipe(id: number, title: string, cuisine: string, protein: string, names: string[]): GraphRecipe {
  const ingredientNames = new Map<number, string>();
  for (const name of names) {
    if (!nameIds.has(name)) nameIds.set(name, nameIds.size + 1);
    ingredientNames.set(nameIds.get(name)!, name);
  }
  return {
    id,
    title,
    cuisine,
    protein,
    imagePath: title,
    ingredientIds: [...ingredientNames.keys()],
    ingredientNames,
  };
}

const pantry = ["olive oil", "garlic", "lemon", "parsley", "salt", "pepper"];
const recipes: GraphRecipe[] = [
  recipe(1, "Carbonara", "italian", "pork", ["spaghetti", "eggs", "pecorino", "bacon", "black pepper", "garlic"]),
  recipe(2, "Cacio e Pepe", "italian", "veg", ["spaghetti", "pecorino", "black pepper", "olive oil", "salt", "butter"]),
  recipe(3, "Lemon Chicken", "mediterranean", "chicken", [...pantry, "chicken"]),
  recipe(4, "Chickpea Pasta", "mediterranean", "veg", [...pantry, "chickpeas", "short pasta"]),
  recipe(5, "Shakshuka", "mediterranean", "veg", ["eggs", "canned tomatoes", "garlic", "olive oil", "parsley", "onion"]),
  recipe(6, "Meatloaf", "american", "beef", ["ground beef", "onion", "eggs", "breadcrumbs", "ketchup", "garlic"]),
  recipe(7, "Tacos", "mexican", "chicken", ["chicken", "tortillas", "salsa", "onion", "lime", "cilantro"]),
  recipe(8, "Dal", "indian", "veg", ["red lentils", "garlic", "cumin", "onion", "lemon", "rice"]),
  recipe(9, "Chili", "american", "beef", ["ground beef", "onion", "garlic", "chili powder", "canned tomatoes", "black beans"]),
  recipe(10, "Stir Fry", "asian", "veg", ["broccoli", "garlic", "ginger", "soy sauce", "rice", "carrot"]),
  recipe(11, "Salmon", "asian", "fish", ["salmon", "soy sauce", "garlic", "ginger", "broccoli", "lime"]),
  recipe(12, "Ratatouille", "french", "veg", ["eggplant", "zucchini", "garlic", "olive oil", "canned tomatoes", "thyme"]),
];

function likes(guestId: number, ids: number[], at = "2026-08-15T12:00:00"): SwipeRec[] {
  return ids.map((recipeId) => ({ recipeId, direction: "like" as const, createdAt: `${at}+${guestId}` }));
}

function passes(ids: number[]): SwipeRec[] {
  return ids.map((recipeId) => ({ recipeId, direction: "pass" as const, createdAt: "2026-08-15T12:00:00" }));
}

describe("week-plan", () => {
  it("refuses a trio when fewer than three recipes are liked", () => {
    const swipes = [...likes(1, [3]), ...likes(2, [3]), ...passes([6, 9])];
    const plan = planWeek(recipes, swipes);
    assert.equal(plan.ok, false);
    if (!plan.ok) assert.match(plan.message, /three liked/i);
  });

  it("finds common ingredients in the liked set", () => {
    const swipes = [...likes(1, [3, 4, 5]), ...likes(2, [3, 4, 5]), ...likes(3, [3, 4])];
    const plan = planWeek(recipes, swipes);
    assert.equal(plan.ok, true);
    const names = plan.common.map((c) => c.name);
    assert.ok(names.includes("garlic"));
    assert.ok(names.includes("olive oil") || names.includes("parsley"));
  });

  it("returns exactly three picks when the house has enough likes", () => {
    const swipes = [
      ...likes(1, [3, 4, 5, 1]),
      ...likes(2, [3, 4, 5, 2]),
      ...likes(3, [3, 4, 12]),
      ...likes(4, [4, 5, 12]),
    ];
    const plan = planWeek(recipes, swipes);
    assert.equal(plan.ok, true);
    if (plan.ok) {
      assert.equal(plan.picks.length, 3);
      assert.deepEqual(plan.picks.map((p) => p.rank), [1, 2, 3]);
    }
  });

  it("applies a diversity penalty so the trio is not three of the same dinner", () => {
    const chickenItalian = [
      recipe(21, "Piccata", "italian", "chicken", [...pantry, "chicken", "capers"]),
      recipe(22, "Herb Chicken", "italian", "chicken", [...pantry, "chicken", "oregano"]),
      recipe(23, "Garlic Chicken", "italian", "chicken", [...pantry, "chicken", "butter"]),
    ];
    const other = recipe(24, "Shakshuka", "mediterranean", "veg", ["eggs", "canned tomatoes", "garlic", "olive oil", "parsley", "onion"]);
    const house = [...chickenItalian, other];
    const swipes = [
      ...likes(1, [21, 22, 23, 24]),
      ...likes(2, [21, 22, 23, 24]),
      ...likes(3, [21, 22, 24]),
      ...likes(4, [21, 24]),
    ];
    const plan = planWeek(house, swipes);
    assert.equal(plan.ok, true);
    if (plan.ok) {
      const chickenItalianCount = plan.picks.filter((p) => p.cuisine === "italian" && p.protein === "chicken").length;
      assert.ok(chickenItalianCount < 3);
      assert.ok(plan.picks.some((p) => p.recipeId === 24));
    }
  });

  it("builds a liked set from popularity before mining ingredients", () => {
    const pops = [
      { recipeId: 3, likes: 4, passes: 0, ratio: 0.8, pop: 1.2, lastLikeAt: "t" },
      { recipeId: 4, likes: 3, passes: 0, ratio: 0.75, pop: 1.0, lastLikeAt: "t" },
      { recipeId: 6, likes: 0, passes: 4, ratio: 0, pop: 0, lastLikeAt: null },
    ];
    const liked = likedSet(pops, 10, 1);
    assert.deepEqual(liked.map((l) => l.recipeId), [3, 4]);
    const common = commonIngredients([3, 4], recipes);
    assert.ok(common.some((c) => c.name === "garlic"));
  });
});
