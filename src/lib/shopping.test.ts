import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { estimateRecipeLines, estimateRecipeMoney, estimateStores, moneyNameSkipped, paidMatch, setHousePrices } from "./shop-prices";
import { shopSame } from "./shopping";

describe("shopping merge", () => {
  it("groups plain garlic and garlic cloves", () => {
    assert.equal(shopSame("garlic", "garlic cloves", "item", "clove"), true);
    assert.equal(shopSame("garlic", "garlic cloves", "clove", "clove"), true);
    assert.equal(shopSame("garlic", "garlic cloves", "item", "item"), true);
  });

  it("keeps jar or powder garlic separate", () => {
    assert.equal(shopSame("garlic", "minced garlic", "item", "item"), false);
    assert.equal(shopSame("garlic", "garlic powder", "item", "item"), false);
    assert.equal(shopSame("garlic", "jarred garlic", "item", "item"), false);
  });

  it("estimates the full recipe and only the missing items", () => {
    const ings = [
      { name: "ground beef", quantity: 1, unit: "lb", aisle: "meat" },
      { name: "onion", quantity: 1, unit: "whole", aisle: "produce" },
      { name: "salt", quantity: 1, unit: "tsp", aisle: "spices" },
    ];
    const all = estimateRecipeMoney(ings, ["ground beef", "onion"]);
    const some = estimateRecipeMoney(ings, ["onion"]);
    assert.ok(all.cook > 0);
    assert.equal(all.cook, all.shop);
    assert.equal(some.cook, all.cook);
    assert.ok(some.shop > 0);
    assert.ok(some.shop < some.cook);
    assert.equal(estimateRecipeMoney(ings, []).shop, 0);
  });

  it("drops skipped ingredients from cook and shop totals", () => {
    const ings = [
      { name: "ground beef", quantity: 1, unit: "lb", aisle: "meat" },
      { name: "onion", quantity: 1, unit: "whole", aisle: "produce" },
    ];
    const all = estimateRecipeMoney(ings, ["ground beef", "onion"]);
    const skipBeef = estimateRecipeMoney(ings, ["ground beef", "onion"], [], ["ground beef"]);
    assert.ok(skipBeef.cook < all.cook);
    assert.ok(skipBeef.shop < all.shop);
    assert.equal(skipBeef.cook, skipBeef.shop);
    assert.equal(moneyNameSkipped(["ground beef"], "Ground Beef"), true);
  });

  it("prices each ingredient and skips staples", () => {
    const lines = estimateRecipeLines([
      { name: "ground beef", quantity: 1, unit: "lb", aisle: "meat" },
      { name: "salt", quantity: 1, unit: "tsp", aisle: "spices" },
    ]);
    const beef = lines.find((row) => row.name === "ground beef");
    const salt = lines.find((row) => row.name === "salt");
    assert.ok(beef && beef.cost > 0);
    assert.equal(salt?.cost, 0);
  });

  it("does not price egg from eggplant on a receipt", () => {
    assert.equal(paidMatch("egg", "eggplant"), false);
    assert.equal(paidMatch("egg", "eggs"), true);
    assert.equal(paidMatch("whole milk", "milk"), true);
  });

  it("prices 400ml of matsoni like a yogurt tub, not 400 pantry items", () => {
    const line = estimateRecipeLines([{ name: "matsoni or yoghurt", quantity: 400, unit: "ml", aisle: "pantry" }])[0];
    assert.ok(line);
    assert.ok(line.cost > 0);
    assert.ok(line.cost < 8);
    const yoghurt = estimateRecipeLines([{ name: "natural yoghurt", quantity: 500, unit: "g", aisle: "pantry" }])[0];
    assert.ok(yoghurt && yoghurt.cost < 8);
  });

  it("prices a prime rib roast like meat, not a pantry staple", () => {
    const roast = [{ name: "prime rib roast", quantity: 1, unit: "item", aisle: "pantry" }];
    const money = estimateRecipeMoney(roast, ["prime rib roast"]);
    assert.ok(money.shop > 40);
    const sixLb = estimateRecipeMoney([{ name: "prime rib roast", quantity: 6, unit: "lb", aisle: "meat" }], ["prime rib roast"]);
    assert.equal(sixLb.shop, 77.88);
  });

  it("estimates all five stores and picks the cheapest", () => {
    const stores = estimateStores([
      { name: "ground beef", quantity: 1.5, unit: "lb", aisle: "meat" },
      { name: "black beans", quantity: 15, unit: "oz", aisle: "pantry" },
      { name: "chili powder", quantity: 2, unit: "tbsp", aisle: "spices" },
    ]);
    assert.deepEqual(
      stores.map((row) => row.name),
      ["Publix", "Target", "Walmart", "Winn Dixie", "Aldi"],
    );
    const aldi = stores.find((row) => row.id === "aldi");
    const publix = stores.find((row) => row.id === "publix");
    assert.ok(aldi && publix);
    assert.equal(aldi.cheapest, true);
    assert.equal(stores.filter((row) => row.cheapest).length, 1);
    assert.ok(aldi.total < publix.total);
    assert.ok(stores.every((row) => row.total > 0));
  });

  it("uses a house price instead of a blown-up estimate", () => {
    setHousePrices([{ name: "matsoni or yoghurt", price: 2.48 }]);
    const line = estimateRecipeLines([{ name: "matsoni or yoghurt", quantity: 400, unit: "count", aisle: "pantry" }])[0];
    assert.equal(line?.cost, 2.48);
    setHousePrices([]);
  });

  it("groups onions unless the type differs", () => {
    assert.equal(shopSame("onion", "onions", "item", "item"), true);
    assert.equal(shopSame("onion", "yellow onion", "item", "item"), true);
    assert.equal(shopSame("red onion", "yellow sweet onion", "item", "item"), false);
    assert.equal(shopSame("onion", "green onion", "item", "item"), false);
  });
});
