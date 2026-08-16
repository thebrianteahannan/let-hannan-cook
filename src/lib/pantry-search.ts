import { namesMatch, norm, similarNames } from "@/lib/pantry";
import { INGREDIENT_FORMS, PANTRY_SUBS } from "@/lib/pantry-subs";

export type PantrySearchHit = {
  name: string;
  inPantry: boolean;
  where?: "pantry" | "spices" | "garden";
  note?: string;
};

export type PantrySearchResult = {
  query: string;
  found: boolean;
  matches: PantrySearchHit[];
  related: PantrySearchHit[];
  substitutes: PantrySearchHit[];
};

const TALK = new Set([
  "hey", "please", "um", "uh", "so", "do", "does", "did", "can", "could", "i", "we", "you", "have", "got", "any", "some",
  "a", "an", "the", "in", "my", "our", "this", "that", "there", "is", "are", "of", "or", "not", "left", "still",
  "pantry", "fridge", "refrigerator", "kitchen", "house", "cupboard", "garden", "yard",
]);

export function parsePantryQuery(raw: string) {
  const words = norm(raw)
    .split(" ")
    .filter((w) => w && !TALK.has(w));
  return words.join(" ").trim();
}

function sameItem(a: string, b: string) {
  if (norm(a) === norm(b)) return true;
  const wa = norm(a).split(" ").filter(Boolean);
  const wb = norm(b).split(" ").filter(Boolean);
  return wa.length === wb.length && namesMatch(a, b);
}

function haveItem(name: string, items: string[]) {
  return items.find((item) => similarNames(name, item) || namesMatch(name, item));
}

function haveSame(name: string, items: string[]) {
  return items.find((item) => sameItem(name, item));
}

function whereItem(name: string, pantry: string[], spices: string[], garden: string[]): "pantry" | "spices" | "garden" | undefined {
  if (haveItem(name, pantry)) return "pantry";
  if (haveItem(name, spices)) return "spices";
  if (haveItem(name, garden)) return "garden";
  return undefined;
}

function uniqHits(rows: PantrySearchHit[]) {
  const out: PantrySearchHit[] = [];
  for (const row of rows) {
    if (out.some((x) => sameItem(x.name, row.name))) continue;
    out.push(row);
  }
  return out;
}

function rankName(query: string, name: string) {
  const nq = norm(query);
  const nn = norm(name);
  if (nq === nn) return 0;
  if (nn.startsWith(nq)) return 1;
  if (namesMatch(query, name)) return 2;
  return 3;
}

function extraForms(query: string) {
  const out: string[] = [];
  for (const [key, forms] of Object.entries(INGREDIENT_FORMS)) {
    if (similarNames(query, key) || namesMatch(query, key) || forms.some((f) => similarNames(query, f))) {
      out.push(...forms);
    }
  }
  return out;
}

function substituteRows(query: string) {
  const out: { name: string; note?: string }[] = [];
  for (const [key, alts] of Object.entries(PANTRY_SUBS)) {
    if (similarNames(query, key) || namesMatch(query, key)) out.push(...alts);
    for (const alt of alts) {
      if (similarNames(query, alt.name) || namesMatch(query, alt.name)) {
        out.push({ name: key, note: `in place of ${alt.name}` });
      }
    }
  }
  return out;
}

export function searchPantry(
  rawQuery: string,
  pantry: string[],
  spices: string[],
  catalog: string[],
  garden: string[] = [],
): PantrySearchResult {
  const query = parsePantryQuery(rawQuery);
  if (!query) return { query: "", found: false, matches: [], related: [], substitutes: [] };

  const stock = [...pantry, ...spices, ...garden];
  const matches = uniqHits(
    stock
      .filter((name) => similarNames(query, name))
      .sort((a, b) => rankName(query, a) - rankName(query, b) || a.localeCompare(b))
      .map((name) => ({
        name,
        inPantry: true,
        where: whereItem(name, pantry, spices, garden),
      })),
  );

  const relatedNames = [...catalog, ...stock, ...extraForms(query)];
  const related = uniqHits(
    relatedNames
      .filter((name) => similarNames(query, name))
      .sort((a, b) => rankName(query, a) - rankName(query, b) || a.localeCompare(b))
      .map((name) => {
        const hit = haveSame(name, stock);
        return {
          name: hit || name,
          inPantry: Boolean(hit),
          where: hit ? whereItem(name, pantry, spices, garden) : undefined,
        };
      })
      .filter((row) => !matches.some((m) => sameItem(m.name, row.name))),
  ).slice(0, 8);

  const substitutes = uniqHits(
    substituteRows(query)
      .filter((row) => !similarNames(query, row.name) && !matches.some((m) => sameItem(m.name, row.name)))
      .map((row) => {
        const hit = haveItem(row.name, stock);
        return {
          name: hit || row.name,
          inPantry: Boolean(hit),
          where: whereItem(row.name, pantry, spices, garden),
          note: row.note,
        };
      }),
  ).slice(0, 8);

  return { query, found: matches.length > 0, matches, related, substitutes };
}
