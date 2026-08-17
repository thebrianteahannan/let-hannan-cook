import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FOOD_FRESH_DAYS, foodSnapshotNeedsUpdate, latestFoodCreatedAt } from "./pantry-fresh";
import { asAvailableHome } from "./available-cache";
import { asCookedHome } from "./cooked-cache";
import { asPantryHome } from "./pantry-cache";
import { asRecipesHome } from "./recipes-cache";
import { asShoppingHome } from "./shopping-cache";
import { asVoteHome } from "./vote-cache";
import { canonicalizeItems, dedupeItems, namesMatch, norm, pantryIncludes, productIngredients, similarNames } from "./pantry";
import { cutHallucination, parseItemList } from "./vision";

describe("pantry matching", () => {
  it("finds pantry items without scanning every name", () => {
    assert.equal(pantryIncludes(["tomatoes", "eggs"], "tomato"), true);
    assert.equal(pantryIncludes(["cherry tomatoes"], "tomato"), true);
    assert.equal(pantryIncludes(["rice"], "chicken"), false);
  });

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

  it("keeps a short garden list and drops yard junk", () => {
    const dump = ["basil", "tomato", "mint", "grass", "soil", "lettuce", "kale", "spinach", "pepper", "cucumber", "zucchini", "onion"];
    const items = cutHallucination(dump.filter((n) => n !== "grass" && n !== "soil"), "garden");
    assert.ok(items.includes("basil"));
    assert.ok(items.includes("tomato"));
    assert.ok(items.length <= 8);
    const parsed = parseItemList(dump.join("\n"), "garden");
    assert.ok(!parsed.includes("grass"));
    assert.ok(!parsed.includes("soil"));
    assert.ok(parsed.length <= 8);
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

describe("pantry cache", () => {
  it("keeps snapshot lists from a home payload", () => {
    const home = asPantryHome({
      guestId: 24,
      catalog: ["salt"],
      spiceCatalog: ["cumin"],
      gardenCatalog: ["basil"],
      fridge: [{ id: 1, items: ["milk"], photos: [] }],
      pantry: [],
      spices: [],
      garden: [],
    });
    assert.equal(home?.guestId, 24);
    assert.equal(home?.fridge[0]?.id, 1);
    assert.deepEqual(home?.catalog, ["salt"]);
  });
});

describe("available cache", () => {
  it("keeps meal and sauce lists from a home payload", () => {
    const home = asAvailableHome({
      meals: [{ id: 1, title: "Soup", missing: [] }],
      desserts: [{ id: 4, title: "Pie", missing: [] }],
      sauces: [{ id: 2, title: "Pesto", missing: [] }],
      interestedIds: [1],
      canMark: true,
      foodUpdatedAt: "2026-08-16T12:00:00Z",
    });
    assert.equal(home?.meals[0]?.id, 1);
    assert.equal(asAvailableHome({ meals: [{ id: 3, title: "Frank's&#174; Dip" }], sauces: [], interestedIds: [], canMark: false })?.meals[0]?.title, "Frank's® Dip");
    assert.equal(home?.desserts[0]?.id, 4);
    assert.equal(home?.sauces[0]?.id, 2);
    assert.deepEqual(home?.interestedIds, [1]);
    assert.equal(home?.canMark, true);
  });
});

describe("recipes cache", () => {
  it("keeps the catalog from a home payload", () => {
    const home = asRecipesHome({
      recipes: [{ id: 3, title: "Soup", missing: ["salt"], cookCost: 1, shopCost: 2 }],
      againIds: [3],
      interestedIds: [3],
      canMark: true,
    });
    assert.equal(home?.recipes[0]?.id, 3);
    assert.deepEqual(home?.againIds, [3]);
    assert.deepEqual(home?.interestedIds, [3]);
    assert.equal(home?.canMark, true);
  });
});

describe("shopping cache", () => {
  it("keeps the list from a home payload", () => {
    const home = asShoppingHome({
      items: [{ name: "garlic", quantity: 1, unit: "clove", aisle: "produce", checked: false }],
      catalog: [{ name: "garlic", aisle: "produce" }],
      paid: [{ name: "garlic", price: 0.5, store: "aldi" }],
      house: [{ name: "garlic", price: 0.4 }],
      canAdd: true,
    });
    assert.equal(home?.items[0]?.name, "garlic");
    assert.equal(home?.catalog[0]?.name, "garlic");
    assert.equal(home?.paid[0]?.price, 0.5);
    assert.equal(home?.canAdd, true);
  });
});

describe("vote cache", () => {
  it("keeps the swipe deck from a home payload", () => {
    const home = asVoteHome({
      mode: "all",
      counts: { available: 2, cooking: 1, cooked: 4 },
      feed: "All",
      recipes: [{ id: 7, title: "Soup" }],
      pool: 12,
    });
    assert.equal(home?.mode, "all");
    assert.equal(home?.recipes[0]?.id, 7);
    assert.equal(home?.counts.cooking, 1);
    assert.equal(home?.pool, 12);
  });
});

describe("cooked cache", () => {
  it("keeps the cooked archive from a home payload", () => {
    const home = asCookedHome({
      recipes: [{ id: 9, title: "Soup" }],
      catalog: [{ id: 10, title: "Pie" }],
      interestedIds: [9],
      canMark: true,
    });
    assert.equal(home?.recipes[0]?.id, 9);
    assert.equal(home?.catalog[0]?.id, 10);
    assert.deepEqual(home?.interestedIds, [9]);
  });
});
