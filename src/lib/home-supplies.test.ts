import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { addMonths, supplyDue } from "./home-supply-due";

describe("home supplies", () => {
  it("adds months for a filter change", () => {
    assert.equal(addMonths("2026-01-15", 3), "2026-04-15");
    assert.equal(addMonths("2026-11-30", 2), "2027-01-30");
  });

  it("marks a filter due when the interval has passed", () => {
    const due = supplyDue("2025-11-01", 3, "2026-03-01");
    assert.equal(due.due, true);
    assert.equal(due.dueOn, "2026-02-01");
    assert.match(due.dueLabel, /Due/);
  });

  it("waits until the next change when it is still fresh", () => {
    const next = supplyDue("2026-01-01", 6, "2026-03-01");
    assert.equal(next.due, false);
    assert.match(next.dueLabel, /Next/);
  });

  it("asks for a last-changed date on a scheduled item", () => {
    const hit = supplyDue(null, 3, "2026-03-01");
    assert.equal(hit.due, true);
    assert.equal(hit.dueLabel, "Set last changed");
  });

  it("does not schedule paper goods", () => {
    assert.deepEqual(supplyDue(null, null, "2026-03-01"), { due: false, dueOn: "", dueLabel: "" });
  });
});
