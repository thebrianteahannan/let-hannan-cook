import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { requestLabel, tidyRequestTitle } from "./recipe-request";

describe("recipe request", () => {
  it("trims and caps a name", () => {
    assert.equal(tidyRequestTitle("  pad   thai  "), "pad thai");
    assert.equal(tidyRequestTitle("x".repeat(200)).length, 120);
  });

  it("labels a photo ping when there is no name", () => {
    assert.equal(requestLabel("", true), "Suggest this recipe");
    assert.equal(requestLabel("Carbonara", true), "Carbonara");
    assert.equal(requestLabel("  ", false), "");
  });
});
