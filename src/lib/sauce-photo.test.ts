import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sauceImageFits, saucePhotoQueries } from "./sauce-photo";

describe("sauce photos", () => {
  it("searches ketchup for a Heinz bottle name", () => {
    const queries = saucePhotoQueries("Heinz ketchup");
    assert.ok(queries.some((row) => /^ketchup$/i.test(row) || /tomato ketchup/i.test(row)));
    assert.equal(sauceImageFits("Heinz ketchup", "File:Tomato ketchup.jpg"), true);
    assert.equal(sauceImageFits("Heinz ketchup", "File:Random landscape.jpg"), false);
  });

  it("maps BBQ to barbecue and RedHot to a hot sauce", () => {
    assert.ok(saucePhotoQueries("BBQ sauce").some((row) => /barbecue/i.test(row)));
    assert.ok(saucePhotoQueries("Frank's RedHot").some((row) => /hot sauce|buffalo/i.test(row)));
    assert.equal(sauceImageFits("pesto", "File:Basil pesto.jpg"), true);
    assert.equal(sauceImageFits("pesto", "File:Chocolate cake.jpg"), false);
  });

  it("does not treat a logo filename as a fit", () => {
    assert.equal(sauceImageFits("ranch", "File:Company logo.svg"), false);
  });
});
