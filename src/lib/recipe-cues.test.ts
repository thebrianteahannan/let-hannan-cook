import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cueParts, offsiteMethod, recipeCues, splitMethod } from "./recipe-cues";

describe("recipe cues", () => {
  it("pulls hidden timing and ice-bath steps out of a short method", () => {
    const cues = recipeCues(
      "Peel the prawns, boil the shells in a litre of water for twenty minutes and strain the broth.\n\nPoach the prawns in that broth for exactly two minutes and drop them straight into iced water.\n\nChill the broth completely; it becomes the base of the dressing.",
    );
    const blob = cues.join(" ").toLowerCase();
    assert.ok(blob.includes("exactly two minutes"));
    assert.ok(blob.includes("iced water") || blob.includes("ice"));
    assert.ok(cues.length <= 5);
  });

  it("surfaces a buried do-not in a long pastry paragraph", () => {
    const cues = recipeCues(
      "Pour 1/4 cup water in a slow, steady stream, through the feed tube until the dough just holds together when pinched. If necessary, add more water. Do not process more than 30 seconds.\nTurn the dough onto your work surface and gather into a ball.",
    );
    assert.ok(cues.some((cue) => /do not process more than 30 seconds/i.test(cue)));
  });

  it("keeps ordinary stir-and-cook lines out of the don't-miss list", () => {
    const cues = recipeCues("Chop the onion. Add the garlic and cook 5 minutes. Stir in the tomatoes and simmer.");
    assert.equal(cues.length, 0);
  });

  it("marks cue phrases inside a longer step", () => {
    const step = "Poach the prawns in that broth for exactly two minutes and drop them straight into iced water.";
    const parts = cueParts(step, ["exactly two minutes"]);
    assert.deepEqual(
      parts.filter((part) => part.hit).map((part) => part.text.toLowerCase()),
      ["exactly two minutes"],
    );
    assert.ok(parts.some((part) => !part.hit && part.text.includes("Poach")));
  });

  it("ignores blog asides and chilli false matches", () => {
    assert.equal(recipeCues("I used canned chickpeas, since I've never actually seen them dried.").length, 0);
    assert.equal(recipeCues("Lift out the chilli and serve with fried plantain, bread or boiled ground provisions.").length, 0);
  });

  it("splits a wall of text into readable steps", () => {
    const steps = splitMethod(
      "Knead a stiff dough from the flour, egg, water and salt and work it fifteen minutes. Cover the dough and rest it forty minutes; that is what makes it pliable. Chop the lamb by knife into a fine crumb.",
    );
    assert.ok(steps.length >= 3);
  });

  it("spots a catalog that only left a source-page placeholder", () => {
    const hit = offsiteMethod("Full method on the source page.\n\nhttps://www.bbcgoodfood.com/recipes/foo", "");
    assert.equal(hit.offsite, true);
    assert.equal(hit.url, "https://www.bbcgoodfood.com/recipes/foo");
    assert.equal(offsiteMethod("Chop the onion and cook 5 minutes.", "https://example.com").offsite, false);
  });
});
