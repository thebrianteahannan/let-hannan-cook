import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseSourceSuggestion } from "./source-parse";

function statusOf(err: unknown) {
  return typeof err === "object" && err && "status" in err ? Number((err as { status: number }).status) : 0;
}

describe("parseSourceSuggestion", () => {
  it("keeps a person's name", () => {
    const parsed = parseSourceSuggestion("  Gordon Ramsay ");
    assert.equal(parsed.kind, "person");
    assert.equal(parsed.name, "Gordon Ramsay");
    assert.equal(parsed.url, "");
    assert.equal(parsed.social, false);
  });

  it("maps a YouTube @handle to a known cook", () => {
    const parsed = parseSourceSuggestion("https://www.youtube.com/@Maangchi");
    assert.equal(parsed.kind, "youtube");
    assert.equal(parsed.name, "Maangchi");
    assert.equal(parsed.social, true);
    assert.match(parsed.url, /youtube\.com/);
  });

  it("maps an Instagram page to a known cook", () => {
    const parsed = parseSourceSuggestion("instagram.com/joshuaweissman/");
    assert.equal(parsed.kind, "instagram");
    assert.equal(parsed.name, "Joshua Weissman");
    assert.equal(parsed.url, "https://www.instagram.com/joshuaweissman/");
  });

  it("treats @handle as Instagram", () => {
    const parsed = parseSourceSuggestion("@babish");
    assert.equal(parsed.kind, "instagram");
    assert.equal(parsed.name, "Babish");
  });

  it("maps gordonramsay handles onto Gordon Ramsay", () => {
    const parsed = parseSourceSuggestion("https://www.youtube.com/@gordonramsayofficial");
    assert.equal(parsed.name, "Gordon Ramsay");
    assert.equal(parsed.kind, "youtube");
  });

  it("rejects a YouTube video link", () => {
    assert.throws(() => parseSourceSuggestion("https://youtu.be/abc123"), (err: unknown) => {
      assert.equal(statusOf(err), 400);
      return /channel/.test((err as Error).message);
    });
  });

  it("rejects an Instagram post", () => {
    assert.throws(() => parseSourceSuggestion("https://www.instagram.com/p/xyz/"), (err: unknown) => {
      assert.equal(statusOf(err), 400);
      return /profile/.test((err as Error).message);
    });
  });
});
