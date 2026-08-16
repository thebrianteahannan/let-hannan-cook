import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildTasteProfile, type TasteVote } from "./taste-profile";

function votes(rows: [TasteVote["group"], string, "like" | "pass", number][]): TasteVote[] {
  const out: TasteVote[] = [];
  for (const [group, label, direction, n] of rows) {
    for (let i = 0; i < n; i++) out.push({ guestId: 1, group, label, direction });
  }
  return out;
}

describe("buildTasteProfile", () => {
  it("waits until there are enough votes", () => {
    const hit = buildTasteProfile(votes([["cuisine", "Thai", "like", 4]]));
    assert.equal(hit.votes, 4);
    assert.match(hit.line, /not enough/i);
    assert.deepEqual(hit.likes, []);
  });

  it("sketches cuisines, proteins, and skip reminders", () => {
    const hit = buildTasteProfile(
      votes([
        ["cuisine", "Thai", "like", 8],
        ["cuisine", "Italian", "like", 6],
        ["cuisine", "British", "pass", 5],
        ["protein", "chicken", "like", 7],
        ["protein", "liver", "pass", 4],
        ["food", "blue cheese", "pass", 3],
        ["food", "yogurt", "like", 3],
        ["dessert", "cake", "pass", 5],
        ["drink", "coffee", "like", 4],
      ]),
    );
    assert.ok(hit.votes >= 8);
    assert.match(hit.line, /thai/i);
    assert.match(hit.line, /chicken/i);
    assert.ok(hit.likes.includes("Thai"));
    assert.ok(hit.likes.includes("Chicken"));
    assert.ok(hit.skips.includes("Blue Cheese") || hit.skips.includes("Liver"));
    assert.match(hit.line, /dessert/i);
  });
});
