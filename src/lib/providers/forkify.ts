import { aisleOf, type PublicMeal } from "@/lib/providers/themealdb";

const BASE = "https://forkify-api.jonas.io/api/v2/recipes";

export class ForkifyLimitError extends Error {
  constructor() {
    super("Forkify rate limit");
    this.name = "ForkifyLimitError";
  }
}

export const FORKIFY_QUERIES = [
  "carrot", "broccoli", "asparagus", "cauliflower", "corn", "cucumber", "green pepper", "lettuce",
  "mushrooms", "onion", "potato", "pumpkin", "red pepper", "tomato", "beetroot", "brussel sprouts",
  "peas", "zucchini", "radish", "sweet potato", "artichoke", "leek", "cabbage", "celery", "chili",
  "garlic", "basil", "coriander", "parsley", "dill", "rosemary", "oregano", "cinnamon", "saffron",
  "green bean", "bean", "chickpea", "lentil", "apple", "apricot", "avocado", "banana", "blackberry",
  "blueberry", "cherry", "coconut", "fig", "grape", "grapefruit", "lemon", "lime", "mango", "melon",
  "orange", "papaya", "peach", "pear", "pineapple", "plum", "pomegranate", "raspberry", "strawberry",
  "watermelon", "salad", "pizza", "pasta", "popcorn", "lobster", "steak",   "bbq", "pudding", "hamburger",
  "pie", "cake", "sausage", "tacos", "kebab", "poutine", "seafood", "chips", "fries", "masala", "paella",
  "som tam", "chicken", "toast", "tofu", "hummus", "fajitas", "lasagna", "chocolate", "croissant",
  "arepas", "pierogi", "donuts", "rendang", "sushi", "ice cream", "duck", "curry", "beef", "lamb",
  "turkey", "pork", "fish", "crab", "bacon", "ham", "pepperoni", "ribs", "shrimp", "ramen", "soup",
  "pesto", "salsa", "gravy", "chimichurri", "vinaigrette", "aioli", "hollandaise", "marinara",
];

export const FORKIFY_PEOPLE: Record<string, string> = {
  "the pioneer woman": "Ree Drummond",
  "jamie oliver": "Jamie Oliver",
  "what's gaby cooking": "Gaby Dalkin",
  "whats gaby cooking": "Gaby Dalkin",
  "101 cookbooks": "Heidi Swanson",
  "closet cooking": "Kevin Lynch",
  "two peas and their pod": "Maria Lichty",
  "my baking addiction": "Jamie Schler",
  "a spicy perspective": "Sommer Collier",
  "the vintage mixer": "Vintage Mixer",
  "vintage mixer": "Vintage Mixer",
  "pastry affair": "Pastry Affair",
  "lisa's kitchen": "Lisa's Kitchen",
  "bbc good food": "BBC Good Food",
  "simply recipes": "Simply Recipes",
  "all recipes": "Allrecipes",
  "allrecipes": "Allrecipes",
  "bon appetit": "Bon Appétit",
  "bon appétit": "Bon Appétit",
  "epicurious": "Epicurious",
  "real simple": "Real Simple",
  "chow": "Chowhound",
};

export type ForkifyHit = { id: string; title: string; publisher: string; imageUrl: string };

export type ForkifyMeal = PublicMeal & { publisher: string };

function clean(s: string) {
  return s.replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
}

function httpsUrl(url: string) {
  return url.replace(/^http:\/\//i, "https://");
}

function proteinOf(title: string) {
  const t = title.toLowerCase();
  if (t.includes("chicken")) return "chicken";
  if (t.includes("beef") || t.includes("steak") || t.includes("burger")) return "beef";
  if (t.includes("pork") || t.includes("bacon")) return "pork";
  if (t.includes("salmon") || t.includes("fish") || t.includes("shrimp") || t.includes("crab")) return "fish";
  if (t.includes("tofu") || t.includes("veg")) return "veg";
  return "other";
}

export function feedForPublisher(publisher: string) {
  const key = publisher.trim().toLowerCase();
  return FORKIFY_PEOPLE[key] || publisher.trim() || "Forkify";
}

async function getJson(url: string) {
  for (let i = 0; i < 4; i += 1) {
    const res = await fetch(url, { cache: "no-store" });
    if (res.status === 429) throw new ForkifyLimitError();
    if (res.status >= 500) {
      await new Promise((r) => setTimeout(r, 600 * (i + 1)));
      continue;
    }
    if (!res.ok) return null;
    return res.json();
  }
  return null;
}

export async function searchForkify(query: string): Promise<ForkifyHit[]> {
  const data = (await getJson(`${BASE}?search=${encodeURIComponent(query)}`)) as {
    data?: { recipes?: { id: string; title: string; publisher: string; image_url: string }[] };
  } | null;
  return (data?.data?.recipes || []).map((row) => ({
    id: String(row.id),
    title: clean(row.title || ""),
    publisher: row.publisher || "",
    imageUrl: httpsUrl(row.image_url || ""),
  }));
}

function toMeal(raw: {
  title?: string;
  publisher?: string;
  source_url?: string;
  image_url?: string;
  servings?: number;
  cooking_time?: number;
  ingredients?: { quantity?: number | null; unit?: string; description?: string }[];
}): ForkifyMeal | null {
  const title = clean(raw.title || "");
  const ingredients = (raw.ingredients || [])
    .map((row) => {
      const name = clean(row.description || "").toLowerCase();
      if (!name || /:$/.test(name) || /^(for the|to serve|to garnish)\b/.test(name)) return null;
      return {
        name,
        quantity: typeof row.quantity === "number" && row.quantity > 0 ? row.quantity : 1,
        unit: (row.unit || "").trim() || "item",
        aisle: aisleOf(name),
      };
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row));
  if (!title || ingredients.length < 3) return null;
  const sourceUrl = httpsUrl(raw.source_url || "");
  let sourceName = raw.publisher || "Forkify";
  try {
    if (sourceUrl) sourceName = new URL(sourceUrl).hostname.replace(/^www\./, "");
  } catch {
    /* keep publisher */
  }
  return {
    title,
    summary: `${title} — from ${raw.publisher || sourceName}.`,
    instructions: sourceUrl ? `Full method on the source page.\n\n${sourceUrl}` : "Follow the ingredient list and cook through.",
    imageUrl: httpsUrl(raw.image_url || ""),
    sourceName,
    sourceUrl,
    cookTimeMin: raw.cooking_time || 40,
    servings: raw.servings || 4,
    cuisine: "other",
    protein: proteinOf(title),
    ingredients,
    publisher: raw.publisher || sourceName,
  };
}

export async function getForkifyRecipe(id: string): Promise<ForkifyMeal | null> {
  const data = (await getJson(`${BASE}/${encodeURIComponent(id)}`)) as {
    data?: { recipe?: Parameters<typeof toMeal>[0] };
  } | null;
  return data?.data?.recipe ? toMeal(data.data.recipe) : null;
}

export async function mealsFromForkify(query: string, limit = 8, skip: Set<string> = new Set()) {
  const hits = await searchForkify(query);
  const out: PublicMeal[] = [];
  for (const hit of hits) {
    if (out.length >= limit) break;
    if (skip.has(hit.title.toLowerCase())) continue;
    const meal = await getForkifyRecipe(hit.id);
    if (!meal || skip.has(meal.title.toLowerCase())) continue;
    out.push(meal);
  }
  return out;
}
