import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { recipeAllergy } from "./allergy-names";

describe("allergies", () => {
  it("blocks peanut butter when someone here is allergic to peanuts", () => {
    const hit = recipeAllergy("Satay chicken", ["peanut butter", "soy sauce", "chicken"], [
      { id: 2, displayName: "Jacob", names: ["peanuts"] },
    ]);
    assert.equal(hit?.person, "Jacob");
    assert.equal(hit?.allergen, "peanuts");
  });

  it("does not block peanuts for someone who is not eating", () => {
    const hit = recipeAllergy("Satay chicken", ["peanut butter", "chicken"], []);
    assert.equal(hit, null);
  });

  it("treats dairy as cheese and milk", () => {
    const hit = recipeAllergy("Cacio e pepe", ["spaghetti", "pecorino", "black pepper"], [
      { id: 1, displayName: "Sam", names: ["dairy"] },
    ]);
    assert.equal(hit?.allergen, "dairy");
  });
});
