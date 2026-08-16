import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { daysUntilBirthday, formatBirthday, parseBirthday, whenBirthday } from "./birthday-date";

describe("birthday date", () => {
  it("stores month and day", () => {
    assert.equal(parseBirthday("8-16"), "08-16");
    assert.equal(parseBirthday("02-29"), "02-29");
    assert.equal(parseBirthday(""), "");
  });

  it("rejects a fake date", () => {
    assert.throws(() => parseBirthday("2-30"), /real date/);
    assert.throws(() => parseBirthday("13-01"), /real date/);
  });

  it("counts days until the next birthday", () => {
    const from = new Date(2026, 7, 16);
    assert.equal(daysUntilBirthday("08-16", from), 0);
    assert.equal(daysUntilBirthday("08-17", from), 1);
    assert.equal(daysUntilBirthday("08-15", from), 364);
    assert.equal(daysUntilBirthday("", from), null);
  });

  it("labels upcoming birthdays", () => {
    assert.equal(formatBirthday("08-16"), "Aug 16");
    assert.equal(whenBirthday(0), "today");
    assert.equal(whenBirthday(1), "tomorrow");
    assert.equal(whenBirthday(12), "in 12 days");
  });
});
