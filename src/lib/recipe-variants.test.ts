import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  cookedWhen,
  formatCookedDay,
  formatIngredientLine,
  groupCooked,
  parseIngredientLine,
  todayYmd,
  variantRoot,
  versionLabel,
} from "./recipe-variants";

describe("recipe variants", () => {
  it("groups children with the original recipe", () => {
    assert.equal(variantRoot(null, 4), 4);
    assert.equal(variantRoot(4, 9), 4);
    const groups = groupCooked([
      { id: 4, parentId: null, rank: 2, archivedAt: "2026-08-01T12:00:00.000Z", cookedOn: "2026-08-01" },
      { id: 9, parentId: 4, rank: 5, archivedAt: "2026-08-16T12:00:00.000Z", cookedOn: "2026-08-16" },
      { id: 2, parentId: null, rank: 1, archivedAt: "2026-07-01T12:00:00.000Z", cookedOn: "2026-07-01" },
    ]);
    assert.equal(groups.length, 2);
    assert.equal(groups[0]![0]!.id, 2);
    assert.deepEqual(
      groups[1]!.map((row) => row.id),
      [9, 4],
    );
  });

  it("uses the cooked date when present", () => {
    assert.equal(cookedWhen({ archivedAt: "2026-08-16T18:00:00.000Z", cookedOn: "2026-08-01" }), "2026-08-01");
    assert.equal(cookedWhen({ archivedAt: "2026-08-16T18:00:00.000Z" }), "2026-08-16");
    const formatted = formatCookedDay("2026-08-16");
    assert.match(formatted, /16/);
    assert.match(formatted, /2026/);
    assert.equal(todayYmd(new Date(2026, 7, 16)), "2026-08-16");
    assert.equal(versionLabel({ parentId: null, variantNote: "" }), "Original");
    assert.equal(versionLabel({ parentId: 4, variantNote: "no wine" }), "no wine");
  });

  it("parses ingredient lines", () => {
    assert.deepEqual(parseIngredientLine("2 cups onion"), {
      quantity: 2,
      unit: "cups",
      name: "onion",
      optional: false,
    });
    assert.deepEqual(parseIngredientLine("1/2 tsp salt (optional)"), {
      quantity: 0.5,
      unit: "tsp",
      name: "salt",
      optional: true,
    });
    assert.deepEqual(parseIngredientLine("1 1/2 cups milk"), {
      quantity: 1.5,
      unit: "cups",
      name: "milk",
      optional: false,
    });
    assert.deepEqual(parseIngredientLine("onion"), {
      quantity: 1,
      unit: "item",
      name: "onion",
      optional: false,
    });
    assert.equal(parseIngredientLine("  "), null);
    assert.equal(formatIngredientLine({ quantity: 2, unit: "cups", name: "onion", optional: true }), "2 cups onion (optional)");
  });
});
