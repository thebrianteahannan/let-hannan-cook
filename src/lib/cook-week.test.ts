import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { thisWeekDays, toggleCookOn, weekMonday, ymd } from "./cook-week";

describe("cook week", () => {
  it("starts the week on Monday", () => {
    const monday = weekMonday(new Date(2026, 7, 16));
    assert.equal(ymd(monday), "2026-08-10");
    const days = thisWeekDays(new Date(2026, 7, 16));
    assert.equal(days[0]?.short, "Mon");
    assert.equal(days[0]?.date, "2026-08-10");
    assert.equal(days[6]?.short, "Sun");
    assert.equal(days[6]?.date, "2026-08-16");
    assert.equal(days.find((row) => row.today)?.date, "2026-08-16");
  });

  it("taps the same day again to clear it", () => {
    assert.equal(toggleCookOn("2026-08-17", "2026-08-17"), null);
    assert.equal(toggleCookOn("2026-08-17", "2026-08-18"), "2026-08-18");
    assert.equal(toggleCookOn(null, "2026-08-18"), "2026-08-18");
  });
});
