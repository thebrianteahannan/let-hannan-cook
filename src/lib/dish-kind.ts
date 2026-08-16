export type DishKind = "meal" | "sauce";

export function isSauceTitle(title: string) {
  const t = title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (
    /(sauce|pesto|gravy|dressing|vinaigrette|aioli|chimichurri|hollandaise|bearnaise|marinara|alfredo|romesco|mustard)$/.test(t)
  ) {
    return true;
  }
  return /^(salsa( verde| roja)?|pico de gallo|tzatziki|mole( negro| poblano)?|teriyaki|hoisin|bechamel|veloute|nuoc cham|ssamjang|puttanesca|arrabbiata)$/.test(
    t,
  );
}

export function dishKindOf(title: string): DishKind {
  return isSauceTitle(title) ? "sauce" : "meal";
}

export function isSauceFeed(name: string) {
  const k = name.trim().toLowerCase();
  return k === "sauce recipes" || k === "homemade sauces" || /\bsauce recipes?\b/.test(k);
}
