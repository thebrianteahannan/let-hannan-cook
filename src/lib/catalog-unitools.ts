import { addPublicMeal } from "@/lib/feeds";
import { aisleOf, type PublicMeal } from "@/lib/providers/themealdb";

type Loc = { en?: string };
type UniRecipe = {
  url?: string;
  country?: string;
  name?: Loc;
  summary?: Loc;
  baseServings?: number;
  cookMinutes?: number;
  prepMinutes?: number;
  photo?: { url?: string } | null;
  ingredients?: { name?: Loc; quantity?: number; unit?: string }[];
  steps?: { text?: Loc }[];
};

function proteinOf(title: string) {
  const t = title.toLowerCase();
  if (t.includes("chicken")) return "chicken";
  if (t.includes("beef") || t.includes("steak")) return "beef";
  if (t.includes("pork") || t.includes("bacon")) return "pork";
  if (t.includes("fish") || t.includes("salmon") || t.includes("shrimp")) return "fish";
  if (t.includes("tofu") || t.includes("veg")) return "veg";
  return "other";
}

function toMeal(row: UniRecipe, cuisine: string): PublicMeal | null {
  const title = (row.name?.en || "").trim();
  const ingredients = (row.ingredients || [])
    .map((ing) => {
      const name = (ing.name?.en || "").trim().toLowerCase();
      if (!name) return null;
      return { name, quantity: ing.quantity || 1, unit: ing.unit || "item", aisle: aisleOf(name) };
    })
    .filter((ing): ing is NonNullable<typeof ing> => Boolean(ing));
  const instructions = (row.steps || []).map((step) => (step.text?.en || "").trim()).filter(Boolean).join("\n\n");
  if (!title || ingredients.length < 3 || !instructions) return null;
  return {
    title,
    summary: (row.summary?.en || `${title} — a ${cuisine} recipe.`).trim(),
    instructions,
    imageUrl: row.photo?.url || "",
    sourceName: "theunitools.com",
    sourceUrl: row.url || "https://theunitools.com/en/data",
    cookTimeMin: (row.cookMinutes || 0) + (row.prepMinutes || 0) || 40,
    servings: row.baseServings || 4,
    cuisine,
    protein: proteinOf(title),
    ingredients,
  };
}

export async function importUnitoolsCatalog() {
  const res = await fetch("https://theunitools.com/data/unitools-recipes-v1.json", {
    cache: "no-store",
    headers: { "User-Agent": "LetHannanCook/1.0" },
  });
  if (!res.ok) return { added: 0 };
  const data = (await res.json()) as {
    countries?: { code: string; cuisine?: Loc }[];
    recipes?: UniRecipe[];
  };
  const cuisines = new Map(
    (data.countries || []).map((row) => [row.code, (row.cuisine?.en || "").replace(/\s+cuisine$/i, "").toLowerCase() || "other"]),
  );
  let added = 0;
  for (const row of data.recipes || []) {
    const cuisine = cuisines.get(row.country || "") || "other";
    const meal = toMeal(row, cuisine);
    if (!meal) continue;
    const feed = cuisine.replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
    if (addPublicMeal(meal, feed || "UniTools", false).added) added += 1;
  }
  console.log(`UniTools catalog: ${added} recipes`);
  return { added };
}
