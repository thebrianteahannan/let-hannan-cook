import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pastDays, thisWeekDays, toggleCookOn, upcomingDays, weekMonday, weekdayLabel, ymd } from "./cook-week";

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

  it("looks ahead from today, not back at earlier weekdays", () => {
    const now = new Date(2026, 7, 16);
    const days = upcomingDays(now, 7);
    assert.equal(days[0]?.short, "Sun");
    assert.equal(days[0]?.date, "2026-08-16");
    assert.equal(days[0]?.today, true);
    assert.equal(days[7]?.short, "Sun");
    assert.equal(days[7]?.date, "2026-08-23");
    assert.equal(days.length, 8);
    const past = pastDays(now, 7);
    assert.equal(past[0]?.date, "2026-08-09");
    assert.equal(past[6]?.date, "2026-08-15");
    assert.ok(past.every((row) => row.date < "2026-08-16"));
    assert.equal(weekdayLabel("2026-08-17"), "Mon");
  });

  it("taps the same day again to clear it", () => {
    assert.equal(toggleCookOn("2026-08-17", "2026-08-17"), null);
    assert.equal(toggleCookOn("2026-08-17", "2026-08-18"), "2026-08-18");
    assert.equal(toggleCookOn(null, "2026-08-18"), "2026-08-18");
  });
});
