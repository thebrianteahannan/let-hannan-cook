import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { forSpeech, overviewLines, pickVoice, speakBeat } from "./cook-speech";

describe("cook speech", () => {
  it("says measures the way a person would", () => {
    assert.equal(forSpeech("Bake at 350°F for 20 min."), "Bake at 350 degrees Fahrenheit for 20 minutes.");
    assert.equal(forSpeech("1/2 tbsp olive oil and 2 tsp salt"), "one half tablespoon olive oil and 2 teaspoon salt");
    assert.equal(forSpeech("a 5:00 wait"), "a 5 minute wait");
    assert.equal(forSpeech("Sauté the onions"), "saw-tay the onions");
  });

  it("turns a wait into a full spoken sentence", () => {
    const said = speakBeat({
      id: "w",
      kind: "wait",
      line: "Let it sit 5 minutes so the juice comes out.",
      detail: "Let it sit 5 minutes so the juice comes out.",
      seconds: 300,
      stated: true,
    });
    assert.match(said, /This needs a little time/);
    assert.match(said, /Let it sit 5 minutes/);
  });

  it("builds an overview from every beat", () => {
    const lines = overviewLines([
      { id: "g", kind: "gather", line: "Get everything on the counter.", detail: "You'll need salt.", seconds: 90, stated: false },
      { id: "d", kind: "do", line: "Fry the pork chops.", detail: "Fry the pork chops.", seconds: 360, stated: false },
    ]);
    assert.equal(lines.length, 2);
    assert.match(lines[0], /Get everything on the counter/);
    assert.match(lines[1], /Fry the pork chops/);
  });

  it("prefers a natural English voice over novelty ones", () => {
    const voice = pickVoice([
      { name: "Albert", lang: "en-US", default: true },
      { name: "Samantha", lang: "en-US" },
      { name: "Google Deutsch", lang: "de-DE" },
    ]);
    assert.equal(voice?.name, "Samantha");
  });
});
