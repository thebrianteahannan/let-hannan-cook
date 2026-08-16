import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { titleFitsPhoto } from "./photo-fit";

describe("photo fit", () => {
  it("keeps vanilla cake from matching red velvet", () => {
    assert.equal(titleFitsPhoto("vanilla cake", "File:Red Velvet Cake Waldorf.jpg"), false);
    assert.equal(titleFitsPhoto("vanilla cake", "File:Vanilla cake with frosting.jpg"), true);
  });

  it("accepts chocolate cake when both words are present", () => {
    assert.equal(titleFitsPhoto("chocolate cake", "Chocolate Fudge Cake"), true);
    assert.equal(titleFitsPhoto("lemon cake", "Piece of chocolate cake on a plate"), false);
  });
});
