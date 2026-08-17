import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isRecipeVoteMode, isVoteMode, remainingIds, VOTE_MODES } from "./vote-mode-info";

describe("vote modes", () => {
  it("knows the four house modes", () => {
    assert.deepEqual([...VOTE_MODES], ["all", "available", "cooking", "cooked"]);
    assert.equal(isVoteMode("available"), true);
    assert.equal(isVoteMode("snacks"), false);
    assert.equal(isRecipeVoteMode("cooked"), true);
    assert.equal(isRecipeVoteMode("all"), false);
  });

  it("drops recipes you already swiped in that mode", () => {
    assert.deepEqual(remainingIds([3, 1, 2, 4], [2, 3]), [1, 4]);
  });

  it("keeps the next short stack in order", () => {
    assert.deepEqual(remainingIds([8, 3, 5, 1, 9], [3]).slice(0, 3), [8, 5, 1]);
  });
});
