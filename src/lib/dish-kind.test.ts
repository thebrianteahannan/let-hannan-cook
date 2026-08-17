import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { dishKindOf, isDessertTitle, isSauceTitle } from "./dish-kind";

describe("dish kind", () => {
  it("keeps sauces ahead of desserts", () => {
    assert.equal(isSauceTitle("Basil pesto"), true);
    assert.equal(dishKindOf("dessert caramel sauce"), "sauce");
  });

  it("tags dessert titles and TheMealDB dessert category", () => {
    assert.equal(isDessertTitle("Apple Frangipan Tart"), true);
    assert.equal(isDessertTitle("Peanut Butter Cheesecake"), true);
    assert.equal(isDessertTitle("chocolate chip cookies"), true);
    assert.equal(isDessertTitle("Zucchini Brownies"), true);
    assert.equal(isDessertTitle("Baked Apple Donuts"), true);
    assert.equal(isDessertTitle("Black Forest gateau"), true);
    assert.equal(isDessertTitle("Sachertorte"), true);
    assert.equal(isDessertTitle("Crème brûlée"), true);
    assert.equal(isDessertTitle("Unbelievably easy mince pies"), true);
    assert.equal(isDessertTitle("To Die For Blueberry Muffins"), true);
    assert.equal(dishKindOf("Banana Pancakes", "Dessert"), "dessert");
    assert.equal(dishKindOf("Banana Pancakes"), "meal");
  });

  it("leaves savory pies and crab cakes as meals", () => {
    assert.equal(isDessertTitle("Chicken pot pie"), false);
    assert.equal(isDessertTitle("Shepherd's pie"), false);
    assert.equal(isDessertTitle("Easy Shepherd&#8217;s Pie"), false);
    assert.equal(isDessertTitle("Beef and Mustard Pie"), false);
    assert.equal(isDessertTitle("Crab cakes"), false);
    assert.equal(isDessertTitle("Yorkshire pudding"), false);
    assert.equal(dishKindOf("Sweet and sour chicken"), "meal");
  });
});
