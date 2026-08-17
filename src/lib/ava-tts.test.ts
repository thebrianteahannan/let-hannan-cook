import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { AVA_VOICE, avaCacheKey, avaRate } from "./ava-tts";

describe("ava tts", () => {
  it("uses PilotFish rates for AvaNeural", () => {
    assert.equal(AVA_VOICE, "en-US-AvaNeural");
    assert.equal(avaRate("step"), "+8%");
    assert.equal(avaRate("overview"), "+12%");
  });

  it("keys the cache by voice, rate, and text", () => {
    const a = avaCacheKey("Preheat the oven.", "+8%");
    const b = avaCacheKey("Preheat the oven.", "+12%");
    assert.equal(a.length, 40);
    assert.notEqual(a, b);
  });
});
