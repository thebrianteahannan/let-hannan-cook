export type PublicMeal = {
  title: string;
  summary: string;
  instructions: string;
  imageUrl: string;
  sourceName: string;
  sourceUrl: string;
  cookTimeMin: number;
  servings: number;
  cuisine: string;
  protein: string;
  category?: string;
  ingredients: { name: string; quantity: number; unit: string; aisle: string }[];
};

type MealRaw = Record<string, string | null>;

function frac(s: string) {
  if (s.includes("/")) {
    const [n, d] = s.split("/");
    const a = Number(n);
    const b = Number(d);
    if (a && b) return a / b;
  }
  return Number(s) || 0;
}

export function parseMeasure(raw: string) {
  const t = raw.trim();
  const m = t.match(/^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)\s*(.*)$/);
  if (!m) return { quantity: 1, unit: t || "item" };
  const qtyPart = m[1];
  let quantity = 0;
  if (qtyPart.includes(" ")) {
    const [w, f] = qtyPart.split(" ");
    quantity = Number(w) + frac(f);
  } else {
    quantity = frac(qtyPart);
  }
  return { quantity: quantity || 1, unit: m[2].trim() || "item" };
}

export function aisleOf(name: string) {
  const n = name.toLowerCase();
  if (/chicken|beef|pork|lamb|sausage|bacon|turkey|duck|steak/.test(n)) return "meat";
  if (/salmon|shrimp|tuna|fish|cod|prawn/.test(n)) return "meat";
  if (/milk|cream|butter|cheese|yogurt|egg|parmesan|mozzarella|feta/.test(n)) return "dairy";
  if (/onion|garlic|lemon|lime|tomato|pepper|chili|herb|basil|parsley|cilantro|potato|carrot|celery|spinach|mushroom|apple|ginger|cucumber/.test(n)) {
    return "produce";
  }
  if (/salt|pepper|cumin|paprika|oregano|cinnamon|turmeric|garam|chili powder/.test(n)) return "spices";
  return "pantry";
}

function proteinOf(category: string) {
  const c = category.toLowerCase();
  if (c.includes("chicken")) return "chicken";
  if (c.includes("beef")) return "beef";
  if (c.includes("pork")) return "pork";
  if (c.includes("seafood") || c.includes("fish")) return "fish";
  if (c.includes("lamb") || c.includes("goat")) return "other";
  if (c.includes("vegetarian") || c.includes("vegan") || c.includes("dessert") || c.includes("starter") || c.includes("side")) return "veg";
  return "other";
}

function sourceOf(meal: MealRaw) {
  const url = (meal.strSource || "").trim();
  if (url) {
    try {
      return { sourceName: new URL(url).hostname.replace(/^www\./, ""), sourceUrl: url };
    } catch {
      return { sourceName: "TheMealDB", sourceUrl: url };
    }
  }
  const id = meal.idMeal || "";
  return { sourceName: "TheMealDB", sourceUrl: id ? `https://www.themealdb.com/meal/${id}` : "https://www.themealdb.com" };
}

function toMeal(meal: MealRaw): PublicMeal | null {
  const ingredients: PublicMeal["ingredients"] = [];
  for (let i = 1; i <= 20; i += 1) {
    const name = (meal[`strIngredient${i}`] || "").trim();
    if (!name) continue;
    const measure = parseMeasure(meal[`strMeasure${i}`] || "");
    ingredients.push({ name: name.toLowerCase(), quantity: measure.quantity, unit: measure.unit, aisle: aisleOf(name) });
  }
  if (ingredients.length < 3) return null;
  const title = (meal.strMeal || "").trim();
  if (!title) return null;
  const src = sourceOf(meal);
  const area = (meal.strArea || "other").toLowerCase();
  return {
    title,
    summary: `${title} — a ${area} ${meal.strCategory || "recipe"} from ${src.sourceName}.`,
    instructions: (meal.strInstructions || "").trim().replace(/\r\n/g, "\n"),
    imageUrl: meal.strMealThumb || "",
    sourceName: src.sourceName,
    sourceUrl: src.sourceUrl,
    cookTimeMin: 45,
    servings: 4,
    cuisine: area,
    protein: proteinOf(meal.strCategory || ""),
    category: meal.strCategory || "",
    ingredients,
  };
}

async function mealsFrom(url: string): Promise<PublicMeal[]> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) return [];
  const data = (await res.json()) as { meals: MealRaw[] | null };
  return (data.meals || []).map(toMeal).filter((m): m is PublicMeal => Boolean(m));
}

export async function searchMeals(query: string): Promise<PublicMeal[]> {
  return mealsFrom(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(query)}`);
}

export async function searchMealsByLetter(letter: string): Promise<PublicMeal[]> {
  const ch = letter.trim().toLowerCase().slice(0, 1);
  if (!/[a-z]/.test(ch)) return [];
  return mealsFrom(`https://www.themealdb.com/api/json/v1/1/search.php?f=${ch}`);
}

export async function listPublicIngredients() {
  const res = await fetch("https://www.themealdb.com/api/json/v1/1/list.php?i=list", { cache: "no-store" });
  if (!res.ok) return [];
  const data = (await res.json()) as { meals: { strIngredient?: string }[] | null };
  return (data.meals || [])
    .map((row) => (row.strIngredient || "").trim().toLowerCase())
    .filter(Boolean)
    .map((name) => ({ name, aisle: aisleOf(name) }));
}

export async function findMeal(title: string): Promise<PublicMeal | null> {
  const parts = title.split(/\s+/).filter(Boolean);
  const queries = [title];
  if (parts.length > 2) queries.push(parts.slice(-2).join(" "));
  if (parts.length) queries.push(parts[parts.length - 1]);
  const seen = new Set<string>();
  for (const q of queries) {
    const key = q.toLowerCase();
    if (key.length < 3 || seen.has(key)) continue;
    seen.add(key);
    const meals = await searchMeals(q);
    const exact = meals.find((m) => m.title.toLowerCase() === title.toLowerCase());
    if (exact) return exact;
    if (meals[0]) return meals[0];
  }
  return null;
}
