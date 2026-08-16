export type TasteVote = {
  guestId: number;
  group: "cuisine" | "protein" | "food" | "snack" | "drink" | "dessert" | "sauce";
  label: string;
  direction: "like" | "pass";
};

export type TasteProfile = {
  votes: number;
  line: string;
  likes: string[];
  skips: string[];
};

const empty: TasteProfile = { votes: 0, line: "", likes: [], skips: [] };

function title(raw: string) {
  return raw
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
    .replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

function tidyLabel(raw: string) {
  const name = title(raw);
  if (!name || name === "Other" || name === "Unknown") return "";
  return name.slice(0, 32);
}

type Bucket = { like: number; pass: number };

function score(row: Bucket) {
  const n = row.like + row.pass;
  if (!n) return 0;
  return (row.like - row.pass) / n;
}

function pick(map: Map<string, Bucket>, want: "like" | "pass", minN: number, limit: number) {
  const out: { name: string; n: number; s: number }[] = [];
  for (const [name, row] of map) {
    const n = row.like + row.pass;
    if (n < minN) continue;
    const s = score(row);
    if (want === "like" && (s < 0.35 || row.like < 2)) continue;
    if (want === "pass" && (s > -0.35 || row.pass < 2)) continue;
    out.push({ name, n, s: want === "like" ? s : -s });
  }
  return out.sort((a, b) => b.s - a.s || b.n - a.n).slice(0, limit).map((row) => row.name);
}

function byGroup(votes: TasteVote[]) {
  const groups = new Map<TasteVote["group"], Map<string, Bucket>>();
  for (const vote of votes) {
    const label = tidyLabel(vote.label);
    if (!label) continue;
    const map = groups.get(vote.group) || new Map();
    const cur = map.get(label) || { like: 0, pass: 0 };
    if (vote.direction === "like") cur.like += 1;
    else cur.pass += 1;
    map.set(label, cur);
    groups.set(vote.group, map);
  }
  return groups;
}

function list(map: Map<string, Bucket> | undefined, want: "like" | "pass", minN: number, limit: number) {
  return map ? pick(map, want, minN, limit) : [];
}

function join(names: string[]) {
  if (!names.length) return "";
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

export function buildTasteProfile(votes: TasteVote[]): TasteProfile {
  const usable = votes.filter((v) => tidyLabel(v.label));
  if (usable.length < 8) {
    return { ...empty, votes: usable.length, line: usable.length ? "Not enough votes yet to sketch how they eat." : "" };
  }
  const groups = byGroup(usable);
  const cuisineLikes = list(groups.get("cuisine"), "like", 3, 3);
  const cuisineSkips = list(groups.get("cuisine"), "pass", 3, 2);
  const proteinLikes = list(groups.get("protein"), "like", 3, 3);
  const proteinSkips = list(groups.get("protein"), "pass", 3, 2);
  const foodLikes = list(groups.get("food"), "like", 2, 3);
  const foodSkips = list(groups.get("food"), "pass", 2, 3);
  const snackLikes = list(groups.get("snack"), "like", 3, 2);
  const drinkLikes = list(groups.get("drink"), "like", 3, 2);
  const dessertLikes = list(groups.get("dessert"), "like", 3, 2);
  const dessertSkips = list(groups.get("dessert"), "pass", 3, 1);
  const sauceLikes = list(groups.get("sauce"), "like", 3, 2);
  const sauceSkips = list(groups.get("sauce"), "pass", 3, 2);

  const likes = [...cuisineLikes, ...proteinLikes, ...foodLikes, ...snackLikes, ...drinkLikes, ...dessertLikes, ...sauceLikes].slice(0, 8);
  const skips = [...foodSkips, ...proteinSkips, ...cuisineSkips, ...sauceSkips, ...dessertSkips].slice(0, 6);

  const bits: string[] = [];
  if (cuisineLikes.length) bits.push(`Leans ${join(cuisineLikes).toLowerCase()}`);
  if (proteinLikes.length) bits.push(`Goes for ${join(proteinLikes).toLowerCase()}`);
  if (proteinSkips.length) bits.push(`Usually skips ${join(proteinSkips).toLowerCase()}`);
  if (foodSkips.length) bits.push(`Watch ${join(foodSkips).toLowerCase()}`);
  if (dessertSkips.length && !dessertLikes.length) bits.push("Not a dessert person");
  else if (dessertLikes.length) bits.push(`Likes ${join(dessertLikes).toLowerCase()}`);
  if (drinkLikes.length) bits.push(`Drinks ${join(drinkLikes).toLowerCase()}`);
  if (sauceLikes.length) bits.push(`Sauces: ${join(sauceLikes).toLowerCase()}`);

  const line = bits.length ? `${bits.join(". ")}.` : "Has voted, but no strong pattern yet.";

  return { votes: usable.length, line, likes, skips };
}

export function emptyTaste(): TasteProfile {
  return { ...empty };
}
