import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FOOD_FRESH_DAYS, foodSnapshotNeedsUpdate, latestFoodCreatedAt } from "./pantry-fresh";
import { canonicalizeItems, dedupeItems, namesMatch, norm, productIngredients, similarNames } from "./pantry";
import { cutHallucination, parseItemList } from "./vision";

describe("pantry matching", () => {
  it("matches close grocery names", () => {
    assert.equal(namesMatch("cherry tomatoes", "tomato"), true);
    assert.equal(namesMatch("eggs", "egg"), true);
    assert.equal(namesMatch("soy sauce", "soy sauce"), true);
    assert.equal(namesMatch("chicken", "rice"), false);
    assert.equal(namesMatch("rice", "rice vinegar"), false);
    assert.equal(namesMatch("spicy chicken ramen", "chicken"), false);
    assert.equal(namesMatch("canned chicken", "chicken"), true);
    assert.equal(namesMatch("canned vegetables", "black beans"), false);
    assert.equal(namesMatch("cheese", "cheddar"), false);
    assert.equal(namesMatch("beans", "black beans"), false);
  });

  it("treats garlic powder as a form of garlic", () => {
    assert.equal(similarNames("garlic", "garlic"), true);
    assert.equal(similarNames("garlic", "garlic cloves"), true);
    assert.equal(similarNames("garlic", "garlic powder"), true);
    assert.equal(similarNames("garlic", "minced garlic"), true);
    assert.equal(similarNames("butter", "peanut butter"), false);
    assert.equal(similarNames("butter", "olive oil"), false);
    assert.equal(similarNames("chicken", "spicy chicken ramen"), false);
  });

  it("keeps the more specific spotted name", () => {
    assert.deepEqual(dedupeItems(["chicken", "canned chicken", "olive oil"]), ["canned chicken", "olive oil"]);
  });

  it("turns packaged foods into cooking ingredients", () => {
    assert.deepEqual(productIngredients("Velveeta shells and cheese"), ["pasta", "cheddar"]);
    assert.ok(productIngredients("Bumble Bee canned chicken").includes("chicken"));
    assert.ok(!productIngredients("peanut butter").includes("butter"));
  });

  it("maps spotted items onto catalog names", () => {
    const catalog = ["tomato", "garlic", "olive oil", "chicken"];
    assert.deepEqual(canonicalizeItems(["Cherry Tomatoes", "GARLIC", "chicken thighs"], catalog), [
      "tomato",
      "garlic",
      "chicken",
    ]);
  });

  it("normalizes punctuation", () => {
    assert.equal(norm("Extra-Virgin Olive Oil"), "extra virgin olive oil");
  });

  it("stops canned-item hallucination loops", () => {
    const items = parseItemList("banana\npeanut butter\ncanned chicken\ncanned soup\ncanned beans\ncanned tuna\ncanned corn");
    assert.ok(items.includes("banana"));
    assert.ok(items.includes("canned chicken"));
    assert.ok(!items.includes("canned corn"));
    assert.deepEqual(cutHallucination(["goldfish", "canned food", "alfredo sauce"]), ["goldfish", "alfredo sauce"]);
  });
});

describe("pantry freshness", () => {
  it("asks for a new food snapshot after a few days, not for missing spices", () => {
    const now = Date.parse("2026-08-16T12:00:00Z");
    assert.equal(foodSnapshotNeedsUpdate(null, now), "missing");
    assert.equal(foodSnapshotNeedsUpdate("2026-08-15T12:00:00Z", now), null);
    assert.equal(foodSnapshotNeedsUpdate("2026-08-13T12:00:00Z", now), "stale");
    assert.equal(FOOD_FRESH_DAYS, 3);
  });

  it("uses that person's latest food snapshot", () => {
    const snaps = [
      { ownerId: 2, createdAt: "2026-08-16T12:00:00Z" },
      { ownerId: 1, createdAt: "2026-08-10T12:00:00Z" },
    ];
    assert.equal(latestFoodCreatedAt(snaps, 1), "2026-08-10T12:00:00Z");
    assert.equal(latestFoodCreatedAt(snaps, 2), "2026-08-16T12:00:00Z");
  });
});
