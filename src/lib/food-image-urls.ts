const ADJ = new Set(["fresh", "dried", "ground", "chopped", "minced", "large", "small", "whole", "extra", "virgin", "boneless", "skinless", "raw", "cooked"]);
const WEAK = new Set(["oil", "sauce", "mix", "powder", "extract", "water", "salt", "pepper", "juice", "stock", "broth", "leaves", "leaf"]);

function titleCase(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

export function foodNameVariants(name: string) {
  const clean = name.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  const stripped = clean.split(" ").filter((w) => !ADJ.has(w)).join(" ");
  const out = [clean, stripped];
  const words = stripped.split(" ").filter(Boolean);
  if (words.length > 1) {
    out.push(words.slice(-2).join(" "));
    const last = words[words.length - 1];
    if (last.length > 3 && !WEAK.has(last)) out.push(last);
  }
  return [...new Set(out.filter((v) => v.length > 1))].map(titleCase);
}

export function mealdbImageGuesses(name: string) {
  return foodNameVariants(name).map((v) => `https://www.themealdb.com/images/ingredients/${encodeURIComponent(v)}.png`);
}
