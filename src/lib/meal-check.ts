import { recipeAllergy } from "@/lib/allergy-names";

export type AgeBand = "child" | "teen" | "adult";

export type MealRead = {
  title: string;
  foods: string[];
  portion: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  satFatG: number;
  fiberG: number;
  sugarG: number;
  sodiumMg: number;
  cholesterolMg: number;
  missing: string[];
  concerns: string[];
  good: string[];
};

export type MealCheck = MealRead & {
  verdict: "good" | "okay" | "concern";
  summary: string;
  person: string;
  ageBand: AgeBand;
  allergy?: { allergen: string };
  disclaimer: string;
  provider: string;
};

const DISCLAIMER =
  "Kitchen estimate from a photo — not lab nutrition and not medical advice. Portions and hidden oils or sauces are easy to miss.";

const LIMITS: Record<AgeBand, { calories: number; sugarG: number; sodiumMg: number; cholesterolMg: number; satFatG: number }> = {
  child: { calories: 600, sugarG: 20, sodiumMg: 600, cholesterolMg: 150, satFatG: 8 },
  teen: { calories: 900, sugarG: 30, sodiumMg: 1000, cholesterolMg: 220, satFatG: 12 },
  adult: { calories: 1100, sugarG: 40, sodiumMg: 1500, cholesterolMg: 300, satFatG: 16 },
};

function num(raw: unknown, max: number) {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(Math.min(max, n));
}

function words(raw: unknown) {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.map((v) => String(v).trim().toLowerCase()).filter((v) => v.length > 1 && v.length < 48))].slice(0, 16);
}

export function parseMealJson(raw: string): MealRead | null {
  const trimmed = raw.trim().replace(/^```(?:json)?\s*|\s*```$/g, "");
  const start = trimmed.indexOf("{");
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(start >= 0 ? trimmed.slice(start) : trimmed);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;
  const obj = parsed as Record<string, unknown>;
  const foods = words(obj.foods || obj.items);
  if (!foods.length) return null;
  return {
    title: String(obj.title || obj.meal || foods[0] || "This plate").trim().slice(0, 64),
    foods,
    portion: String(obj.portion || "one plate").trim().slice(0, 48),
    calories: num(obj.calories, 2500),
    proteinG: num(obj.proteinG ?? obj.protein, 200),
    carbsG: num(obj.carbsG ?? obj.carbs, 300),
    fatG: num(obj.fatG ?? obj.fat, 150),
    satFatG: num(obj.satFatG ?? obj.saturatedFat, 80),
    fiberG: num(obj.fiberG ?? obj.fiber, 60),
    sugarG: num(obj.sugarG ?? obj.sugars, 150),
    sodiumMg: num(obj.sodiumMg ?? obj.sodium, 5000),
    cholesterolMg: num(obj.cholesterolMg ?? obj.cholesterol, 800),
    missing: words(obj.missing),
    concerns: words(obj.concerns),
    good: words(obj.good),
  };
}

export function scoreMeal(
  read: MealRead,
  person: { name: string; allergies: string[]; eatStyle?: string },
  ageBand: AgeBand,
): Omit<MealCheck, "provider"> {
  const style = person.eatStyle || "";
  const allergy = recipeAllergy(read.title, read.foods, [{ id: 1, displayName: person.name, names: person.allergies }]);
  if (style === "taste") {
    const concerns = allergy ? [`${person.name} is allergic to ${allergy.allergen}`] : [];
    return {
      ...read,
      missing: [],
      concerns,
      verdict: allergy ? "concern" : "good",
      summary: allergy ? `Not a good plate for ${person.name} — allergy risk.` : `A tasty plate for ${person.name}.`,
      person: person.name,
      ageBand,
      allergy: allergy ? { allergen: allergy.allergen } : undefined,
      disclaimer: DISCLAIMER,
    };
  }
  const concerns = [...read.concerns];
  const missing = [...read.missing];
  const cap = LIMITS[ageBand];
  const sugarCap = style === "athlete" ? Math.round(cap.sugarG * 1.8) : cap.sugarG;
  const calorieCap = style === "athlete" ? Math.round(cap.calories * 1.35) : cap.calories;
  if (allergy) concerns.unshift(`${person.name} is allergic to ${allergy.allergen}`);
  if (read.calories > calorieCap) concerns.push(`High calories for a ${ageBand} (~${read.calories})`);
  if (read.sugarG > sugarCap) concerns.push(`A lot of sugar (~${read.sugarG} g)`);
  if (read.sodiumMg > cap.sodiumMg) concerns.push(`Salty for a ${ageBand} (~${read.sodiumMg} mg sodium)`);
  if (read.cholesterolMg > cap.cholesterolMg) concerns.push(`High cholesterol (~${read.cholesterolMg} mg)`);
  if (read.satFatG > cap.satFatG) concerns.push(`High saturated fat (~${read.satFatG} g)`);
  const proteinFloor = style === "athlete" && ageBand !== "child" ? 20 : 12;
  if (read.proteinG < proteinFloor && ageBand !== "child") missing.push("enough protein");
  if (read.fiberG < 4) missing.push("fiber (veg, beans, or whole grain)");
  const uniq = (rows: string[]) => [...new Set(rows)].slice(0, 10);
  const nextConcerns = uniq(concerns);
  const nextMissing = uniq(missing);
  const verdict: MealCheck["verdict"] = allergy || nextConcerns.length >= 3 ? "concern" : nextConcerns.length || nextMissing.length >= 2 ? "okay" : "good";
  const summary =
    verdict === "good"
      ? style === "athlete"
        ? `A solid athlete plate for ${person.name}.`
        : `A solid plate for ${person.name}.`
      : verdict === "okay"
        ? `Fine for ${person.name}, with a few gaps.`
        : allergy
          ? `Not a good plate for ${person.name} — allergy risk.`
          : `We would be careful giving this to ${person.name}.`;
  return {
    ...read,
    missing: nextMissing,
    concerns: nextConcerns,
    verdict,
    summary,
    person: person.name,
    ageBand,
    allergy: allergy ? { allergen: allergy.allergen } : undefined,
    disclaimer: DISCLAIMER,
  };
}

const PROMPT = `Look at this plated meal photo.
Reply with JSON only, no markdown:
{"title":"Chicken rice bowl","foods":["chicken","white rice","broccoli"],"portion":"one dinner plate","calories":620,"proteinG":42,"carbsG":55,"fatG":18,"satFatG":4,"fiberG":6,"sugarG":8,"sodiumMg":780,"cholesterolMg":95,"missing":["fruit"],"concerns":[],"good":["lean protein","a vegetable"]}
Name visible foods, not brands. Estimate the whole plate as served.
Calories and grams are estimates. Sodium and cholesterol are milligrams.
missing = food groups this plate lacks (veg, fruit, protein, whole grain, dairy).
concerns = only real issues you can see (fried, sugary drink, huge dessert, almost no veg).
Do not invent hidden sides. If the photo is not food, return {"foods":[]}.`;

function hostCandidates() {
  const env = (process.env.OLLAMA_HOST || "").trim().replace(/\/$/, "");
  return [...new Set([env, "http://127.0.0.1:11434", "http://host.docker.internal:11434"].filter(Boolean))];
}

async function ollamaHost() {
  for (const host of hostCandidates()) {
    try {
      const res = await fetch(`${host}/api/tags`, { signal: AbortSignal.timeout(2500) });
      if (res.ok) return host;
    } catch {
      /* next */
    }
  }
  return hostCandidates()[0];
}

async function ollamaVisionModel(host: string) {
  try {
    const res = await fetch(`${host}/api/tags`, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const data = (await res.json()) as { models?: { name: string }[] };
    const names = (data.models || []).map((m) => m.name);
    for (const want of ["qwen3-vl:8b-instruct", "qwen3-vl:4b-instruct", "qwen2.5vl:7b", "qwen2.5vl", "llama3.2-vision", "llava", "qwen3-vl"]) {
      const hit = names.find((n) => n === want || n.startsWith(`${want}:`));
      if (hit) return hit;
    }
  } catch {
    return null;
  }
  return null;
}

async function readWithOllama(image: string) {
  const host = await ollamaHost();
  const model = await ollamaVisionModel(host);
  if (!model) return null;
  const res = await fetch(`${host}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      stream: false,
      format: "json",
      think: false,
      options: { temperature: 0, num_predict: 900 },
      messages: [{ role: "user", content: PROMPT, images: [image] }],
    }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { message?: { content?: string } };
  const parsed = parseMealJson(data.message?.content || "");
  return parsed ? { parsed, provider: `Ollama ${model}` } : null;
}

async function readWithOpenAI(image: string) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_VISION_MODEL || "gpt-4o-mini",
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: PROMPT },
            { type: "image_url", image_url: { url: `data:image/jpeg;base64,${image}` } },
          ],
        },
      ],
      temperature: 0,
      response_format: { type: "json_object" },
    }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const parsed = parseMealJson(data.choices?.[0]?.message?.content || "");
  return parsed ? { parsed, provider: "OpenAI" } : null;
}

export async function checkMealPhoto(
  image: string,
  person: { name: string; allergies: string[]; eatStyle?: string },
  ageBand: AgeBand,
): Promise<MealCheck> {
  const ollama = await readWithOllama(image).catch(() => null);
  const hit = ollama || (await readWithOpenAI(image).catch(() => null));
  if (!hit) {
    const err = new Error("Could not read the plate. Check Ollama is running, or try a closer photo.");
    (err as Error & { status: number }).status = 503;
    throw err;
  }
  return { ...scoreMeal(hit.parsed, person, ageBand), provider: hit.provider };
}
