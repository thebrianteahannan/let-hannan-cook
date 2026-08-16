import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { flagsFor, hostOf, isHouseRecipe } from "./copyright-review";

describe("copyright review", () => {
  it("reads a hostname from a recipe URL", () => {
    assert.equal(hostOf("https://www.nytimes.com/2020/01/01/cooking/wellington"), "nytimes.com");
    assert.equal(hostOf(""), "");
  });

  it("treats house packs as clear", () => {
    assert.equal(isHouseRecipe("House", "House pack"), true);
    assert.equal(isHouseRecipe("Homemade sauces", "House pack"), true);
    assert.equal(isHouseRecipe("Gordon Ramsay", "TheMealDB"), false);
    const hit = flagsFor({ feedName: "House", sourceName: "House pack", sourceUrl: "", instructionLen: 400 });
    assert.equal(hit.risk, null);
    assert.deepEqual(hit.flags, []);
  });

  it("flags a named cook with a copied method as high risk", () => {
    const hit = flagsFor({
      feedName: "Gordon Ramsay",
      sourceName: "TheMealDB",
      sourceUrl: "https://www.themealdb.com/meal/123",
      instructionLen: 400,
    });
    assert.equal(hit.risk, "high");
    assert.ok(hit.flags.includes("named-person"));
    assert.ok(hit.flags.includes("copied-method"));
  });

  it("flags a cuisine dump from a catalog as review, not a named cook", () => {
    const hit = flagsFor({
      feedName: "Italian",
      sourceName: "TheMealDB",
      sourceUrl: "https://www.themealdb.com/meal/55",
      instructionLen: 200,
    });
    assert.equal(hit.risk, "review");
    assert.ok(hit.flags.includes("copied-method"));
    assert.ok(!hit.flags.includes("named-person"));
  });

  it("flags a New York Times recipe page as high risk", () => {
    const hit = flagsFor({
      feedName: "Italian",
      sourceName: "nytimes.com",
      sourceUrl: "https://cooking.nytimes.com/recipes/123",
      instructionLen: 200,
    });
    assert.equal(hit.risk, "high");
    assert.ok(hit.flags.includes("commercial-publisher"));
  });
});
