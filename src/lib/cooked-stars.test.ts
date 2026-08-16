import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { emptyCookedStars, summarizeRatings } from "./cooked-stars";

describe("cooked star ratings", () => {
  it("averages household scores and keeps your own stars", () => {
    const hit = summarizeRatings(
      [
        { guestId: 1, name: "Brian", stars: 5 },
        { guestId: 2, name: "Vivian", stars: 4 },
      ],
      1,
    );
    assert.equal(hit.starsAvg, 4.5);
    assert.equal(hit.starsN, 2);
    assert.equal(hit.myStars, 5);
    assert.deepEqual(hit.raters, [
      { name: "Brian", stars: 5 },
      { name: "Vivian", stars: 4 },
    ]);
  });

  it("is empty until someone rates", () => {
    assert.deepEqual(summarizeRatings([], 1), emptyCookedStars);
    assert.equal(summarizeRatings([{ guestId: 2, name: "Vivian", stars: 3 }], 1).myStars, 0);
  });
});
