import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { splitReceiptPantry } from "./pantry-receipt";

describe("receipt into pantry", () => {
  it("puts spices on the spice snapshot and splits fridge from shelves", () => {
    const split = splitReceiptPantry(["Milk", "cumin", "eggs", "pasta", "CUMIN", ""], ["cumin", "paprika"]);
    assert.deepEqual(split.fridge, ["milk", "eggs"]);
    assert.deepEqual(split.pantry, ["pasta"]);
    assert.deepEqual(split.spice, ["cumin"]);
    assert.deepEqual(split.food, ["milk", "eggs", "pasta"]);
  });

  it("keeps canned meat on the shelves, not the fridge", () => {
    const split = splitReceiptPantry(["canned chicken", "chicken thighs"], []);
    assert.deepEqual(split.pantry, ["canned chicken"]);
    assert.deepEqual(split.fridge, ["chicken thighs"]);
  });
});
