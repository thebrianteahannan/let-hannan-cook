import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { scoreCookedSuggestions, seedWeight, type SuggestCandidate, type SuggestSeed } from "./cooked-suggest";

function seed(partial: Partial<SuggestSeed> & Pick<SuggestSeed, "id" | "title">): SuggestSeed {
  return {
    cuisine: "italian",
    protein: "chicken",
    ingredientIds: [1, 2, 3],
    ingredientNames: ["chicken", "garlic", "lemon"],
    stars: 5,
    ...partial,
  };
}

function dish(partial: Partial<SuggestCandidate> & Pick<SuggestCandidate, "id" | "title">): SuggestCandidate {
  return {
    cuisine: "italian",
    protein: "chicken",
    imageUrl: "",
    cookTimeMin: 30,
    ingredientIds: [1, 4],
    ingredientNames: ["chicken", "tomato"],
    ...partial,
  };
}

describe("cooked suggestions", () => {
  it("weights five stars higher than unrated", () => {
    assert.ok(seedWeight(5) > seedWeight(0));
    assert.ok(seedWeight(1) < seedWeight(3));
  });

  it("prefers the same cuisine and protein as highly rated cooked dishes", () => {
    const rows = scoreCookedSuggestions(
      [seed({ id: 1, title: "Lemon chicken" })],
      [
        dish({ id: 2, title: "Chicken piccata" }),
        dish({ id: 3, title: "Beef stew", cuisine: "american", protein: "beef", ingredientIds: [9], ingredientNames: ["beef"] }),
      ],
    );
    assert.equal(rows[0]?.title, "Chicken piccata");
    assert.match(rows[0]?.why || "", /italian|chicken/i);
    assert.ok(!rows.some((row) => row.id === 1));
  });

  it("skips salt and oil when explaining a match", () => {
    const rows = scoreCookedSuggestions(
      [seed({ id: 1, title: "Roast", ingredientIds: [10, 11, 12], ingredientNames: ["salt", "olive oil", "rosemary"] })],
      [
        dish({
          id: 2,
          title: "Potatoes",
          cuisine: "other",
          protein: "other",
          ingredientIds: [10, 11, 12],
          ingredientNames: ["salt", "olive oil", "rosemary"],
        }),
      ],
    );
    assert.match(rows[0]?.why || "", /rosemary/i);
    assert.doesNotMatch(rows[0]?.why || "", /salt|olive oil/i);
  });

  it("returns nothing until something is cooked", () => {
    assert.deepEqual(scoreCookedSuggestions([], [dish({ id: 2, title: "Soup" })]), []);
  });
});
