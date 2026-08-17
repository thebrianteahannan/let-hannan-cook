import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { asSuggestKind, suggestKindLabel, tidySuggestName } from "./house-suggest";

describe("house suggestions", () => {
  it("keeps only the four kinds", () => {
    assert.equal(asSuggestKind("youtube"), "youtube");
    assert.equal(asSuggestKind("cook"), "cook");
    assert.equal(asSuggestKind("instagram"), "instagram");
    assert.equal(asSuggestKind("recipe"), "recipe");
    assert.equal(asSuggestKind("tiktok"), "");
  });

  it("trims names and labels kinds", () => {
    assert.equal(tidySuggestName("  Maangchi  "), "Maangchi");
    assert.equal(suggestKindLabel("instagram"), "Instagram");
    assert.equal(suggestKindLabel("cook"), "Chef by name");
    assert.equal(suggestKindLabel("recipe"), "By recipe name");
  });
});
