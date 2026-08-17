import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { decodeHtml, sharePct } from "./format";

describe("decodeHtml", () => {
  it("turns trademark entities into the real mark", () => {
    assert.equal(decodeHtml("Frank's&#174; Red Hot&#174; Buffalo Chicken Dip"), "Frank's® Red Hot® Buffalo Chicken Dip");
    assert.equal(decodeHtml("Frank's&reg; RedHot"), "Frank's® RedHot");
    assert.equal(decodeHtml("Frank's&amp;#174; Red Hot"), "Frank's® Red Hot");
  });

  it("cleans common named entities", () => {
    assert.equal(decodeHtml("Salt &amp; pepper"), "Salt & pepper");
    assert.equal(decodeHtml("Mom&apos;s pie"), "Mom's pie");
  });
});

describe("sharePct", () => {
  it("turns have and missing counts into a percent", () => {
    assert.equal(sharePct(2, 2), 50);
    assert.equal(sharePct(3, 0), 100);
    assert.equal(sharePct(0, 4), 0);
    assert.equal(sharePct(0, 0), 100);
  });
});
