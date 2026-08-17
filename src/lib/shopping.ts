import { getDb } from "@/lib/db";
import { foodImage } from "@/lib/foods";
import { listInterestedRecipes } from "@/lib/interested";
import { namesMatch, norm } from "@/lib/pantry";
import { isSkipped, skipsByRecipe } from "@/lib/recipe-skips";
import { listOverrides } from "@/lib/price-overrides";
import { listPaidPrices } from "@/lib/receipts";
import { ingredientsFor } from "@/lib/recipes";
import type { ShopCatalogItem, ShopLine } from "@/lib/types";

const AISLE_ORDER = ["produce", "meat", "dairy", "pantry", "spices", "other"];
const SKIP = new Set(["the", "and", "fresh", "large", "small", "medium", "whole", "clove", "cloves", "bulb", "head", "bunch", "piece", "pieces"]);
const FORMS = new Set(["powder", "powdered", "granulated", "jar", "jarred", "minced", "paste", "puree", "pickled", "dried", "flakes", "salt", "oil", "roasted", "smoked", "crushed", "frozen", "canned"]);
const VARIETIES = new Set(["red", "yellow", "white", "sweet", "green", "spring", "vidalia", "purple", "spanish", "pearl", "scallion", "shallot", "black", "russet", "yukon", "bell", "jalapeno", "serrano"]);
const SPLIT_VARIETY = new Set(["green", "spring", "scallion"]);

function singular(word: string) {
  if (word.endsWith("oes") && word.length > 4) return `${word.slice(0, -2)}`;
  if (word.endsWith("ies") && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith("s") && !word.endsWith("ss") && word.length > 3) return word.slice(0, -1);
  return word;
}

function shopParts(name: string) {
  const words = norm(name).split(" ").filter(Boolean);
  const form = words.find((w) => FORMS.has(w)) || "";
  const variety = words.filter((w) => VARIETIES.has(w)).sort().join(" ");
  const core = words.filter((w) => !FORMS.has(w) && !VARIETIES.has(w) && !SKIP.has(w));
  const base = singular(core[core.length - 1] || words[words.length - 1] || name);
  return { base, form, variety };
}

function unitFamily(unit: string) {
  const u = singular(unit.toLowerCase().trim());
  if (["clove"].includes(u)) return "clove";
  if (["head", "bulb"].includes(u)) return "head";
  if (["tbsp", "tablespoon", "tsp", "teaspoon", "cup", "ml", "l"].includes(u)) return "volume";
  if (["lb", "oz", "g", "kg"].includes(u)) return "weight";
  return "count";
}

function varietiesOk(a: string, b: string) {
  const splitA = a.split(" ").some((w) => SPLIT_VARIETY.has(w));
  const splitB = b.split(" ").some((w) => SPLIT_VARIETY.has(w));
  if (splitA !== splitB) return false;
  if (!a || !b) return true;
  const as = a.split(" ");
  const bs = b.split(" ");
  return as.every((w) => bs.includes(w)) || bs.every((w) => as.includes(w));
}

function formsOk(a: string, b: string) {
  if (a === b) return true;
  if (!a || !b) return false;
  return false;
}

function unitsOk(base: string, unitA: string, unitB: string) {
  const fa = unitFamily(unitA);
  const fb = unitFamily(unitB);
  if (fa === fb) return true;
  return base === "garlic" && new Set([fa, fb]).has("clove") && new Set([fa, fb]).has("count");
}

export function shopSame(a: string, b: string, unitA = "item", unitB = "item") {
  const pa = shopParts(a);
  const pb = shopParts(b);
  return pa.base === pb.base && formsOk(pa.form, pb.form) && varietiesOk(pa.variety, pb.variety) && unitsOk(pa.base, unitA, unitB);
}

function betterName(a: string, b: string) {
  const pa = shopParts(a);
  const pb = shopParts(b);
  if ((pb.variety && !pa.variety) || (pb.form && !pa.form)) return b;
  if ((pa.variety && !pb.variety) || (pa.form && !pb.form)) return a;
  return a.length >= b.length ? a : b;
}

function addLine(lines: ShopLine[], next: ShopLine) {
  const hit = lines.find((item) => shopSame(item.name, next.name, item.unit, next.unit));
  if (!hit) {
    lines.push(next);
    return;
  }
  hit.quantity += next.quantity;
  hit.name = betterName(hit.name, next.name);
  if (unitFamily(next.unit) === "clove") hit.unit = "cloves";
  else if (next.unit.length > hit.unit.length) hit.unit = next.unit;
  if (next.imageUrl && !hit.imageUrl) hit.imageUrl = next.imageUrl;
  for (const title of next.recipes) {
    if (!hit.recipes.includes(title)) hit.recipes.push(title);
  }
  if (next.source === "needed") hit.source = "needed";
}

function bad(message: string, status: number) {
  const err = new Error(message);
  (err as Error & { status: number }).status = status;
  return err;
}

export function shoppingCatalog(): ShopCatalogItem[] {
  const rows = getDb().prepare("SELECT name, aisle, image_url AS imageUrl FROM ingredients ORDER BY name").all() as { name: string; aisle: string; imageUrl: string }[];
  return rows.map((row) => ({ name: row.name, aisle: row.aisle, imageUrl: foodImage(row.name, row.imageUrl) }));
}

function aisleFor(name: string, catalog: ShopCatalogItem[]) {
  const exact = catalog.find((c) => c.name === name);
  if (exact) return exact.aisle;
  return catalog.find((c) => namesMatch(c.name, name))?.aisle || "other";
}

function sortLines(items: ShopLine[]) {
  return items.sort((a, b) => {
    const aisle = AISLE_ORDER.indexOf(a.aisle) - AISLE_ORDER.indexOf(b.aisle);
    return aisle || a.name.localeCompare(b.name);
  });
}

function neededFromInterested(catalog: ShopCatalogItem[]): ShopLine[] {
  const byRecipe = new Map<number, { title: string; missing: Set<string> }>();
  for (const entry of listInterestedRecipes().filter((row) => row.onMenu)) {
    const cur = byRecipe.get(entry.id) || { title: entry.title, missing: new Set<string>() };
    for (const name of entry.missing) cur.missing.add(name);
    byRecipe.set(entry.id, cur);
  }
  const lines: ShopLine[] = [];
  const skips = skipsByRecipe([...byRecipe.keys()]);
  for (const [recipeId, rec] of byRecipe) {
    if (!rec.missing.size) continue;
    const ings = ingredientsFor(recipeId);
    const skipped = skips.get(recipeId) || [];
    for (const miss of rec.missing) {
      if (isSkipped(skipped, miss)) continue;
      const hit = ings.find((ing) => !ing.optional && namesMatch(miss, ing.name));
      const name = hit?.name || miss;
      addLine(lines, {
        name,
        quantity: hit?.quantity || 1,
        unit: hit?.unit || "item",
        aisle: hit?.aisle || aisleFor(name, catalog),
        imageUrl: foodImage(name),
        source: "needed",
        recipes: [rec.title],
        checked: false,
      });
    }
  }
  return lines;
}

function extrasFromDb(catalog: ShopCatalogItem[]): ShopLine[] {
  const rows = getDb()
    .prepare(
      `SELECT e.name, e.aisle, e.quantity, e.unit, COALESCE(g.display_name, '') AS addedBy
       FROM shopping_extras e
       LEFT JOIN guests g ON g.id = e.added_by
       ORDER BY e.name`,
    )
    .all() as { name: string; aisle: string; quantity: number; unit: string; addedBy: string }[];
  return rows.map((row) => ({
    name: row.name,
    quantity: row.quantity,
    unit: row.unit,
    aisle: row.aisle || aisleFor(row.name, catalog),
    imageUrl: foodImage(row.name),
    source: "extra" as const,
    recipes: [],
    checked: false,
    addedBy: row.addedBy || undefined,
  }));
}

function checkedNames() {
  return new Set(
    (getDb().prepare("SELECT name FROM shopping_checked").all() as { name: string }[]).map((r) => norm(r.name)),
  );
}

export function getShopping() {
  const catalog = shoppingCatalog();
  const checked = checkedNames();
  const needed = neededFromInterested(catalog);
  const extras = extrasFromDb(catalog).filter((extra) => !needed.some((item) => shopSame(item.name, extra.name, item.unit, extra.unit)));
  const items = sortLines(
    [...needed, ...extras].map((item) => ({
      ...item,
      aisle: AISLE_ORDER.includes(item.aisle) ? item.aisle : "other",
      checked: checked.has(norm(item.name)) || [...checked].some((name) => shopSame(name, item.name)),
    })),
  );
  return { items, catalog, paid: listPaidPrices(), house: listOverrides() };
}

export function addShoppingExtra(raw: string, guestId?: number) {
  const name = raw.trim().toLowerCase();
  if (!name) throw bad("Add an item", 400);
  const catalog = shoppingCatalog();
  const needed = neededFromInterested(catalog);
  if (needed.some((item) => shopSame(item.name, name, item.unit, "item"))) return getShopping();
  const hit = catalog.find((c) => c.name === name) || catalog.find((c) => namesMatch(c.name, name));
  getDb()
    .prepare("INSERT OR IGNORE INTO shopping_extras (name, aisle, quantity, unit, created_at, added_by) VALUES (?, ?, 1, 'item', ?, ?)")
    .run(hit?.name || name, hit?.aisle || "other", new Date().toISOString(), guestId ?? null);
  return getShopping();
}

export function removeShoppingExtra(raw: string) {
  const name = raw.trim().toLowerCase();
  getDb().prepare("DELETE FROM shopping_extras WHERE name = ?").run(name);
  getDb().prepare("DELETE FROM shopping_checked WHERE name = ?").run(name);
  return getShopping();
}

export function setShoppingChecked(raw: string, checked: boolean) {
  const name = raw.trim().toLowerCase();
  if (!name) throw bad("Pick an item", 400);
  if (checked) {
    getDb().prepare("INSERT OR REPLACE INTO shopping_checked (name, checked_at) VALUES (?, ?)").run(name, new Date().toISOString());
  } else {
    const rows = getDb().prepare("SELECT name FROM shopping_checked").all() as { name: string }[];
    const del = getDb().prepare("DELETE FROM shopping_checked WHERE name = ?");
    for (const row of rows) {
      if (norm(row.name) === name || shopSame(row.name, name)) del.run(row.name);
    }
  }
  return getShopping();
}
