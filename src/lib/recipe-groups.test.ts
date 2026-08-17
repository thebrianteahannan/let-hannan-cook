import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { groupRecipePicks, recipeGroupKey, recipeReadyOrClose, type RecipeGroup } from "./recipe-groups";
import type { RecipePick } from "./recipes-cache";

function pick(over: Partial<RecipePick> & { id: number }): RecipePick {
  return {
    title: "Dish",
    cuisine: "italian",
    imageUrl: "",
    cookTimeMin: 30,
    protein: "chicken",
    missing: [],
    cookCost: 12,
    shopCost: 0,
    ...over,
  };
}

describe("recipe groups", () => {
  it("keys cuisine, protein, time, ready, and cost", () => {
    const row = pick({ id: 1, cuisine: "thai", protein: "fish", cookTimeMin: 15, missing: ["lime"], cookCost: 22 });
    const keys: Record<RecipeGroup, string> = {
      cuisine: "thai",
      protein: "fish",
      time: "up to 20 min",
      ready: "close",
      cost: "$20 or more",
    };
    for (const [group, key] of Object.entries(keys)) {
      assert.equal(recipeGroupKey(row, group as RecipeGroup), key);
    }
  });

  it("treats zero to two missing items as ready or close", () => {
    assert.equal(recipeReadyOrClose(pick({ id: 1, missing: [] })), true);
    assert.equal(recipeReadyOrClose(pick({ id: 2, missing: ["lime", "fish"] })), true);
    assert.equal(recipeReadyOrClose(pick({ id: 3, missing: ["a", "b", "c"] })), false);
  });

  it("sorts time, ready, and cost in kitchen order", () => {
    const rows = [
      pick({ id: 1, cookTimeMin: 70, missing: ["a", "b", "c"], cookCost: 25 }),
      pick({ id: 2, cookTimeMin: 10, missing: [], cookCost: 4 }),
      pick({ id: 3, cookTimeMin: 40, missing: ["a"], cookCost: 14 }),
    ];
    assert.deepEqual(
      groupRecipePicks(rows, "time").map(([key]) => key),
      ["up to 20 min", "about 45 min", "an hour or more"],
    );
    assert.deepEqual(
      groupRecipePicks(rows, "ready").map(([key]) => key),
      ["ready now", "close", "need a shop"],
    );
    assert.deepEqual(
      groupRecipePicks(rows, "cost").map(([key]) => key),
      ["under $10", "$10 to $20", "$20 or more"],
    );
  });
});
