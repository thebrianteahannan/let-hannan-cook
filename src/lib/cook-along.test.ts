import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { beatKind, cookAlongScript, formatCookClock, parseDuration, prettyList } from "./cook-along";

describe("cook along", () => {
  it("reads stated waits and marks prep", () => {
    const beats = cookAlongScript(
      "Dice tomato, onion, and jalapeño.\nStir with cilantro, lime, and salt.\nLet it sit 5 minutes so the juice comes out.",
      [{ name: "tomato" }, { name: "onion" }, { name: "salt" }],
    );
    assert.equal(beats[0].kind, "gather");
    assert.match(beats[0].detail, /tomato/);
    const dice = beats.find((b) => /dice tomato/i.test(b.line));
    const sit = beats.find((b) => /sit 5 minutes/i.test(b.line));
    assert.equal(dice?.kind, "prep");
    assert.equal(sit?.kind, "wait");
    assert.equal(sit?.seconds, 300);
    assert.equal(sit?.stated, true);
  });

  it("treats a marinade as a wait even without a time", () => {
    const beats = cookAlongScript("Marinate chicken in yogurt, garlic, ginger, and spices.\nSear in a hot skillet.");
    const marinate = beats.find((b) => /marinate/i.test(b.line));
    const sear = beats.find((b) => /sear/i.test(b.line));
    assert.equal(marinate?.kind, "wait");
    assert.ok((marinate?.seconds || 0) >= 10 * 60);
    assert.equal(sear?.kind, "do");
  });

  it("does not invent a script when the method is only a source-page placeholder", () => {
    assert.deepEqual(cookAlongScript("Full method on the source page.\n\nhttps://www.bbcgoodfood.com/recipes/foo"), []);
  });

  it("parses ranges, overnight, and word times", () => {
    assert.equal(parseDuration("marinate 20-30 minutes")?.seconds, 25 * 60);
    assert.equal(parseDuration("chill overnight")?.seconds, 8 * 3600);
    assert.equal(parseDuration("simmer twenty minutes")?.seconds, 20 * 60);
    assert.equal(beatKind("Chop the onions fine."), "prep");
    assert.equal(formatCookClock(90), "1:30");
    assert.equal(prettyList(["basil", "garlic", "salt"]), "basil, garlic, and salt");
  });
});
