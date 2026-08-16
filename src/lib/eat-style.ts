export const EAT_STYLES = [
  {
    id: "athlete",
    name: "Athlete",
    blurb: "Lean and meat-based — eggs, yogurt, chicken, beef, fish. Sugar is fine because they move a lot.",
  },
  {
    id: "taste",
    name: "Taste first",
    blurb: "Cook for flavor. Not tracking weight or health.",
  },
] as const;

export type EatStyleId = (typeof EAT_STYLES)[number]["id"] | "";

const STYLE_IDS = new Set<string>(EAT_STYLES.map((row) => row.id));

const PROTEIN =
  /\b(chicken|beef|steak|pork|turkey|lamb|fish|salmon|tuna|shrimp|cod|egg|eggs|yogurt|bacon|ham|sausage|meat|cottage cheese)\b/i;
const SWEET = /\b(cake|cookie|brownie|cupcake|frosting|candy|donut|doughnut|ice cream|syrup|pancake|waffle)\b/i;

export function isEatStyle(raw: string): raw is Exclude<EatStyleId, ""> {
  return STYLE_IDS.has(raw);
}

export function tidyEatStyle(raw: string): EatStyleId {
  const v = raw.trim().toLowerCase();
  return isEatStyle(v) ? v : "";
}

export function tidyEatNote(raw: string) {
  return raw.trim().replace(/\s+/g, " ").slice(0, 80);
}

export function eatStyleName(id: string) {
  return EAT_STYLES.find((row) => row.id === id)?.name || "";
}

export type EatRecipe = { title: string; protein?: string; ingredients?: string[] };

function haystack(recipe: EatRecipe) {
  return [recipe.title, recipe.protein || "", ...(recipe.ingredients || [])].join(" ").toLowerCase();
}

export function recipeEatFit(style: string, recipe: EatRecipe) {
  if (!isEatStyle(style)) return 0;
  const hay = haystack(recipe);
  const meaty = PROTEIN.test(hay);
  const sweet = SWEET.test(hay);
  if (style === "athlete") {
    let n = 0;
    if (meaty) n += 2;
    if (/\b(egg|eggs|yogurt|chicken|beef|fish|turkey|salmon)\b/i.test(hay)) n += 1;
    if (sweet && !meaty) n -= 1;
    return n;
  }
  if (style === "taste") return sweet ? 1 : 0;
  return 0;
}

export function houseEatScore(styles: string[], recipe: EatRecipe) {
  const active = styles.filter(isEatStyle);
  if (!active.length) return 0;
  return active.reduce((sum, id) => sum + recipeEatFit(id, recipe), 0) / active.length;
}

export function eatFitHint(eaters: { displayName: string; eatStyle: string }[], recipe: EatRecipe) {
  const athletes = eaters.filter((row) => row.eatStyle === "athlete");
  if (athletes.length && recipeEatFit("athlete", recipe) >= 2) {
    const names = athletes.map((row) => row.displayName);
    return names.length === 1 ? `Protein-forward for ${names[0]}` : `Protein-forward for ${names.join(", ")}`;
  }
  return "";
}
