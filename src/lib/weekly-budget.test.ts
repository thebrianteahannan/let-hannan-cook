import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseWeeklyBudget, pickBudgetSwaps, type BudgetCandidate, type BudgetDish } from "./weekly-budget";

function dish(partial: Partial<BudgetDish> & Pick<BudgetDish, "id" | "title" | "shopCost">): BudgetDish {
  return {
    cookOn: "2026-08-17",
    snapshotId: null,
    cuisine: "italian",
    protein: "chicken",
    ...partial,
  };
}

function cand(partial: Partial<BudgetCandidate> & Pick<BudgetCandidate, "id" | "title" | "shopCost">): BudgetCandidate {
  return {
    cuisine: "italian",
    protein: "chicken",
    imageUrl: "",
    ...partial,
  };
}

describe("weekly budget", () => {
  it("parses a dollar cap and treats zero as off", () => {
    assert.equal(parseWeeklyBudget("$150"), 150);
    assert.equal(parseWeeklyBudget("12.345"), 12.35);
    assert.equal(parseWeeklyBudget(0), 0);
    assert.equal(parseWeeklyBudget(-8), 0);
    assert.equal(parseWeeklyBudget(6000), 5000);
  });

  it("picks a cheaper same-protein swap that gets the week under", () => {
    const planned = [dish({ id: 1, title: "Parm", shopCost: 18 }), dish({ id: 2, title: "Salad", shopCost: 4 })];
    const candidates = [
      cand({ id: 3, title: "Beans", shopCost: 3, protein: "bean", cuisine: "mexican" }),
      cand({ id: 4, title: "Rice bowl", shopCost: 6 }),
    ];
    const shop: Record<number, number> = { 1: 18, 2: 4, 3: 3, 4: 6 };
    const swaps = pickBudgetSwaps(planned, candidates, 22, 15, (ids) => ids.reduce((sum, id) => sum + (shop[id] || 0), 0));
    assert.ok(swaps.length >= 1);
    assert.equal(swaps[0]?.fromId, 1);
    assert.equal(swaps[0]?.toId, 4);
    assert.equal(swaps[0]?.weekAfter, 10);
    assert.ok(swaps[0] && swaps[0].weekAfter <= 15);
    assert.ok(swaps.every((row) => row.fromId === 1));
  });

  it("skips recipes already on the week", () => {
    const planned = [dish({ id: 1, title: "Steak", shopCost: 20 }), dish({ id: 2, title: "Soup", shopCost: 5 })];
    const candidates = [cand({ id: 2, title: "Soup", shopCost: 5 })];
    const swaps = pickBudgetSwaps(planned, candidates, 25, 10, () => 25);
    assert.deepEqual(swaps, []);
  });
});
