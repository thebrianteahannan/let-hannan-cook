import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { eatFitHint, houseEatScore, recipeEatFit, tidyEatNote, tidyEatStyle } from "./eat-style";

describe("eat style", () => {
  it("keeps only athlete or taste first", () => {
    assert.equal(tidyEatStyle("Athlete"), "athlete");
    assert.equal(tidyEatStyle("taste"), "taste");
    assert.equal(tidyEatStyle("keto"), "");
    assert.equal(tidyEatNote("  keep it lean  "), "keep it lean");
  });

  it("scores meat and eggs higher for an athlete than pancakes", () => {
    const steak = recipeEatFit("athlete", {
      title: "Steak and eggs",
      protein: "beef",
      ingredients: ["steak", "eggs", "yogurt"],
    });
    const pancakes = recipeEatFit("athlete", {
      title: "Pancakes",
      protein: "",
      ingredients: ["flour", "syrup", "butter"],
    });
    assert.ok(steak >= 2);
    assert.ok(steak > pancakes);
  });

  it("does not hide a sweet dish when someone eats for taste", () => {
    const cake = { title: "Chocolate cake", protein: "", ingredients: ["flour", "sugar", "cocoa"] };
    assert.ok(recipeEatFit("taste", cake) >= 0);
    assert.ok(houseEatScore(["taste"], cake) >= 0);
  });

  it("hints protein-forward plates for athletes who are eating", () => {
    const hint = eatFitHint(
      [{ displayName: "Brian", eatStyle: "athlete" }],
      { title: "Chicken and yogurt", protein: "chicken", ingredients: ["chicken", "yogurt"] },
    );
    assert.match(hint, /Brian/);
    assert.equal(
      eatFitHint([{ displayName: "Vivian", eatStyle: "taste" }], {
        title: "Chicken",
        protein: "chicken",
        ingredients: ["chicken"],
      }),
      "",
    );
  });
});
