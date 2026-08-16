const GENERIC = new Set(["food", "the", "and", "with", "dessert", "dish", "style", "homemade"]);

export function photoTokens(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !GENERIC.has(w));
}

export function titleFitsPhoto(query: string, title: string) {
  const tokens = photoTokens(query);
  const hay = title.toLowerCase();
  if (!tokens.length) return hay.includes(query.trim().toLowerCase());
  const hits = tokens.filter((w) => hay.includes(w)).length;
  if (tokens.length === 1) return hits === 1;
  return hits >= tokens.length - (tokens.length > 3 ? 1 : 0);
}
