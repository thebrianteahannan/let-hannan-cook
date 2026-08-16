import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parsePantryQuery, searchPantry } from "./pantry-search";

const catalog = [
  "garlic",
  "garlic powder",
  "garlic salt",
  "onion",
  "shallot",
  "chives",
  "onion powder",
  "butter",
  "olive oil",
  "vegetable oil",
  "eggs",
  "mayonnaise",
  "flax seed",
  "applesauce",
  "banana",
  "yogurt",
];

describe("pantry lookup", () => {
  it("strips do-I-have phrasing", () => {
    assert.equal(parsePantryQuery("Hey, do I have garlic?"), "garlic");
    assert.equal(parsePantryQuery("garlic powder"), "garlic powder");
  });

  it("lists garlic forms and whether they are in the pantry", () => {
    const result = searchPantry("do I have garlic?", ["garlic powder"], ["garlic salt"], catalog);
    assert.equal(result.query, "garlic");
    assert.equal(result.found, true);
    assert.ok(result.matches.some((row) => row.name === "garlic powder"));
    assert.ok(result.matches.some((row) => row.name === "garlic salt"));
    const related = result.related.map((row) => row.name);
    assert.ok(related.includes("garlic"));
    assert.ok(related.includes("garlic cloves"));
    assert.equal(result.related.find((row) => row.name === "garlic")?.inPantry, false);
  });

  it("does not treat peanut butter as butter, and suggests oil", () => {
    const result = searchPantry("butter", ["peanut butter"], [], catalog);
    assert.equal(result.found, false);
    assert.ok(result.substitutes.some((row) => row.name === "olive oil" && !row.inPantry));
    const withOil = searchPantry("butter", ["olive oil"], [], catalog);
    assert.equal(withOil.found, false);
    assert.equal(withOil.substitutes.find((row) => row.name === "olive oil")?.inPantry, true);
  });

  it("suggests mayonnaise when eggs are missing", () => {
    const result = searchPantry("eggs", ["olive oil"], [], catalog);
    assert.equal(result.found, false);
    const mayo = result.substitutes.find((row) => row.name === "mayonnaise");
    assert.ok(mayo);
    assert.equal(mayo?.inPantry, false);
    const withMayo = searchPantry("eggs", ["mayonnaise"], [], catalog);
    assert.equal(withMayo.substitutes.find((row) => row.name === "mayonnaise")?.inPantry, true);
  });

  it("finds produce saved in the garden", () => {
    const result = searchPantry("do I have tomatoes in the garden?", [], [], catalog, ["tomato"]);
    assert.equal(result.query, "tomatoes");
    assert.equal(result.found, true);
    assert.equal(result.matches[0]?.where, "garden");
  });
});
