import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseMealJson, scoreMeal } from "./meal-check";

const plate = {
  title: "Peanut noodles",
  foods: ["peanut sauce", "noodles", "chicken"],
  portion: "one bowl",
  calories: 720,
  proteinG: 28,
  carbsG: 80,
  fatG: 24,
  satFatG: 5,
  fiberG: 3,
  sugarG: 22,
  sodiumMg: 900,
  cholesterolMg: 70,
  missing: [],
  concerns: [],
  good: ["protein"],
};

describe("meal photo check", () => {
  it("reads nutrients from model JSON", () => {
    const hit = parseMealJson(JSON.stringify({ title: "Salad", foods: ["lettuce", "chicken"], calories: 310, proteinG: 28, fiberG: 5 }));
    assert.equal(hit?.title, "Salad");
    assert.equal(hit?.calories, 310);
    assert.deepEqual(hit?.foods, ["lettuce", "chicken"]);
  });

  it("flags a peanut plate for someone allergic", () => {
    const hit = scoreMeal(plate, { name: "Sam", allergies: ["peanuts"] }, "child");
    assert.equal(hit.verdict, "concern");
    assert.equal(hit.allergy?.allergen, "peanuts");
    assert.match(hit.summary, /Sam/);
  });

  it("treats a balanced adult plate as good", () => {
    const hit = scoreMeal(
      { ...plate, title: "Salmon and veg", foods: ["salmon", "broccoli", "rice"], calories: 540, sugarG: 6, sodiumMg: 480, fiberG: 8, concerns: [], missing: [] },
      { name: "Brian", allergies: [] },
      "adult",
    );
    assert.equal(hit.verdict, "good");
    assert.equal(hit.allergy, undefined);
  });

  it("lets an athlete have more sugar and still wants protein", () => {
    const sugary = { ...plate, sugarG: 55, calories: 700, fiberG: 8, proteinG: 32, sodiumMg: 480, satFatG: 5, cholesterolMg: 70, concerns: [], missing: [] };
    const regular = scoreMeal(sugary, { name: "Vivian", allergies: [] }, "adult");
    const athlete = scoreMeal(sugary, { name: "Brian", allergies: [], eatStyle: "athlete" }, "adult");
    assert.ok(regular.concerns.some((row) => /sugar/i.test(row)));
    assert.ok(!athlete.concerns.some((row) => /sugar/i.test(row)));
    const light = scoreMeal(
      { ...sugary, proteinG: 8, sugarG: 6, calories: 400 },
      { name: "Brian", allergies: [], eatStyle: "athlete" },
      "adult",
    );
    assert.ok(light.missing.includes("enough protein"));
  });

  it("does not nag a taste-first eater about calories", () => {
    const heavy = { ...plate, calories: 1400, sugarG: 50, satFatG: 20, fiberG: 8, proteinG: 40, concerns: [], missing: [] };
    const hit = scoreMeal(heavy, { name: "Vivian", allergies: [], eatStyle: "taste" }, "adult");
    assert.equal(hit.verdict, "good");
    assert.match(hit.summary, /tasty/i);
  });
});
