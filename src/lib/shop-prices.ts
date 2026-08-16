function norm(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

export const SHOP_STORES = [
  { id: "publix", name: "Publix", mult: 1.24 },
  { id: "target", name: "Target", mult: 0.98 },
  { id: "walmart", name: "Walmart", mult: 0.86 },
  { id: "winn-dixie", name: "Winn Dixie", mult: 1.1 },
  { id: "aldi", name: "Aldi", mult: 0.78 },
] as const;

export type ShopStoreTotal = {
  id: (typeof SHOP_STORES)[number]["id"];
  name: string;
  total: number;
  cheapest: boolean;
};

type ShopNeed = { name: string; quantity: number; unit: string; aisle: string; checked?: boolean };

export type PaidHit = { name: string; price: number; store: string };

function sameWord(a: string, b: string) {
  return a === b || a === `${b}s` || b === `${a}s`;
}

export function paidMatch(a: string, b: string) {
  const na = norm(a);
  const nb = norm(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  if (na.length < 3 || nb.length < 3) return false;
  if (na.length <= 4 || nb.length <= 4) {
    const wa = na.split(" ");
    const wb = nb.split(" ");
    return wa.some((w) => wb.some((v) => sameWord(w, v)));
  }
  return na.includes(nb) || nb.includes(na);
}

export function storeIdFromLabel(raw: string) {
  const k = norm(raw);
  if (k.includes("publix")) return "publix";
  if (k.includes("target")) return "target";
  if (k.includes("walmart")) return "walmart";
  if (k.includes("winn")) return "winn-dixie";
  if (k.includes("aldi")) return "aldi";
  return "";
}

function pickPaid(paid: PaidHit[], name: string, storeId?: ShopStoreTotal["id"]) {
  const hits = paid.filter((row) => paidMatch(name, row.name));
  if (!hits.length) return null;
  if (storeId) {
    const same = hits.find((row) => storeIdFromLabel(row.store) === storeId);
    if (same) return same;
  }
  return hits[0];
}

function paidAmount(name: string, storeId: ShopStoreTotal["id"] | undefined, paid: PaidHit[]) {
  const hit = pickPaid(paid, name, storeId);
  if (!hit) return null;
  if (!storeId) return money(hit.price);
  const from = storeIdFromLabel(hit.store);
  if (!from || from === storeId) return money(hit.price);
  const fromMult = SHOP_STORES.find((store) => store.id === from)?.mult ?? 1;
  const toMult = SHOP_STORES.find((store) => store.id === storeId)?.mult ?? 1;
  return money(hit.price * (toMult / fromMult));
}

type Rule = { test: RegExp; price: number; packQty: number; packUnit: string; assume?: number };

const RULES: Rule[] = [
  { test: /prime rib|standing rib|rib roast/, price: 12.98, packQty: 1, packUnit: "lb", assume: 5 },
  { test: /filet mignon|beef tenderloin|tenderloin/, price: 18.98, packQty: 1, packUnit: "lb", assume: 2 },
  { test: /ribeye|rib eye|new york strip|strip steak|porterhouse|t-bone|t bone/, price: 14.98, packQty: 1, packUnit: "lb", assume: 1.5 },
  { test: /brisket|chuck roast|pot roast|rump roast/, price: 6.98, packQty: 1, packUnit: "lb", assume: 3 },
  { test: /lamb|rack of lamb/, price: 9.98, packQty: 1, packUnit: "lb", assume: 2 },
  { test: /lobster|crab legs|\bcrab\b/, price: 16.98, packQty: 1, packUnit: "lb", assume: 1.5 },
  { test: /ground beef|hamburger/, price: 5.48, packQty: 1, packUnit: "lb" },
  { test: /chicken breast|chicken/, price: 3.48, packQty: 1, packUnit: "lb" },
  { test: /\bbeef\b|steak/, price: 6.48, packQty: 1, packUnit: "lb" },
  { test: /pork|bacon/, price: 4.98, packQty: 1, packUnit: "lb" },
  { test: /turkey/, price: 3.98, packQty: 1, packUnit: "lb" },
  { test: /shrimp|salmon|tuna|fish/, price: 7.98, packQty: 1, packUnit: "lb" },
  { test: /black beans|kidney beans|pinto beans|chickpeas|garbanzo/, price: 1.18, packQty: 15, packUnit: "oz" },
  { test: /canned tomato|crushed tomato|diced tomato|tomato sauce/, price: 1.48, packQty: 15, packUnit: "oz" },
  { test: /tomato paste/, price: 1.08, packQty: 6, packUnit: "oz" },
  { test: /\btomato/, price: 0.58, packQty: 1, packUnit: "whole" },
  { test: /beef stock|chicken stock|broth|stock/, price: 1.78, packQty: 32, packUnit: "oz" },
  { test: /white wine|red wine|\bwine\b/, price: 7.98, packQty: 1, packUnit: "bottle" },
  { test: /gruy|swiss|parmesan|mozzarella/, price: 4.48, packQty: 8, packUnit: "oz" },
  { test: /cheddar|shredded cheese|\bcheese\b/, price: 2.48, packQty: 8, packUnit: "oz" },
  { test: /plain flour|\bflour\b/, price: 2.48, packQty: 2, packUnit: "lb" },
  { test: /\bsugar\b/, price: 2.68, packQty: 2, packUnit: "lb" },
  { test: /onion/, price: 0.88, packQty: 1, packUnit: "whole" },
  { test: /garlic/, price: 0.78, packQty: 6, packUnit: "clove" },
  { test: /chili powder|cumin|oregano|paprika|cinnamon|turmeric|garam|thyme|rosemary|basil|spice/, price: 2.28, packQty: 1, packUnit: "jar" },
  { test: /cucumber/, price: 0.78, packQty: 1, packUnit: "whole" },
  { test: /\blemon/, price: 0.48, packQty: 1, packUnit: "whole" },
  { test: /\blime/, price: 0.38, packQty: 1, packUnit: "whole" },
  { test: /cilantro|parsley|basil bunch|mint/, price: 1.18, packQty: 1, packUnit: "bunch" },
  { test: /\bmilk\b/, price: 3.28, packQty: 16, packUnit: "cup" },
  { test: /\beggs?\b/, price: 3.28, packQty: 12, packUnit: "whole" },
  { test: /\bbutter\b/, price: 4.28, packQty: 1, packUnit: "lb" },
  { test: /yogurt|yoghurt|matsoni|matsun|kefir|labneh|skyr/, price: 2.48, packQty: 500, packUnit: "ml" },
  { test: /olive oil|vegetable oil|canola/, price: 6.48, packQty: 1, packUnit: "bottle" },
  { test: /soy sauce|worcestershire|hot sauce|ketchup|mustard|mayo/, price: 2.28, packQty: 1, packUnit: "bottle" },
  { test: /\brice\b/, price: 2.48, packQty: 2, packUnit: "lb" },
  { test: /pasta|spaghetti|macaroni|noodle/, price: 1.28, packQty: 1, packUnit: "lb" },
  { test: /breadcrumbs|panko/, price: 1.78, packQty: 1, packUnit: "jar" },
  { test: /bread|buns|tortilla/, price: 2.48, packQty: 1, packUnit: "pack" },
  { test: /potato/, price: 0.68, packQty: 1, packUnit: "lb" },
  { test: /carrot|celery|pepper|spinach|lettuce/, price: 1.48, packQty: 1, packUnit: "bunch" },
  { test: /ginger/, price: 0.98, packQty: 1, packUnit: "whole" },
];

const AISLE_FALLBACK: Record<string, number> = {
  produce: 1.48,
  meat: 5.48,
  dairy: 2.98,
  pantry: 1.98,
  spices: 2.28,
  other: 1.98,
};

function family(unit: string) {
  const u = norm(unit).replace(/s$/, "");
  if (["clove"].includes(u)) return "clove";
  if (["lb", "pound"].includes(u)) return "lb";
  if (["oz", "ounce"].includes(u)) return "oz";
  if (["g", "gram"].includes(u)) return "g";
  if (["kg"].includes(u)) return "kg";
  if (["cup"].includes(u)) return "cup";
  if (["ml", "milliliter", "millilitre"].includes(u)) return "ml";
  if (["l", "liter", "litre"].includes(u)) return "l";
  if (["tbsp", "tablespoon", "tbs"].includes(u)) return "tbsp";
  if (["tsp", "teaspoon"].includes(u)) return "tsp";
  if (["jar", "bottle", "pack", "bunch", "can", "head", "bulb"].includes(u)) return u;
  return "count";
}

function asUnit(qty: number, unit: string, want: string): number | null {
  const from = family(unit);
  const to = family(want);
  if (from === to) return qty;
  if (to === "jar" || to === "bottle" || to === "pack" || to === "bunch") return 1;
  if (from === "lb" && to === "oz") return qty * 16;
  if (from === "oz" && to === "lb") return qty / 16;
  if (from === "g" && to === "oz") return qty / 28.35;
  if (from === "g" && to === "lb") return qty / 453.6;
  if (from === "kg" && to === "lb") return qty * 2.205;
  if (from === "cup" && to === "oz") return qty * 8;
  if (from === "oz" && to === "cup") return qty / 8;
  if (from === "ml" && to === "ml") return qty;
  if (from === "l" && to === "ml") return qty * 1000;
  if (from === "cup" && to === "ml") return qty * 240;
  if (from === "g" && to === "ml") return qty;
  if (from === "ml" && to === "cup") return qty / 240;
  if (from === "l" && to === "cup") return (qty * 1000) / 240;
  if (from === "ml" && to === "oz") return qty / 29.57;
  if (from === "tbsp" && to === "cup") return qty / 16;
  if (from === "tsp" && to === "cup") return qty / 48;
  if (from === "clove" && to === "count") return qty;
  if (from === "count" && to === "clove") return qty;
  if (from === "count" && to === "whole") return qty;
  if (to === "whole" || to === "count") return from === "count" || from === "clove" ? qty : null;
  return null;
}

function packsFor(qty: number, unit: string, rule: Rule) {
  if (rule.packUnit === "jar" || rule.packUnit === "bottle" || rule.packUnit === "pack") return 1;
  const need = asUnit(qty, unit, rule.packUnit);
  if (need == null || need <= 0) {
    if (rule.assume) return Math.max(rule.assume / rule.packQty, 0.25);
    return 1;
  }
  const raw = need / rule.packQty;
  if (rule.packUnit === "lb" || rule.packUnit === "oz" || rule.packUnit === "cup" || rule.packUnit === "ml") return Math.max(raw, 0.25);
  const measured = ["g", "kg", "ml", "l", "oz", "lb", "cup"].includes(family(unit));
  if (measured) return 1;
  return Math.min(8, Math.max(1, Math.ceil(raw - 1e-9)));
}

function ruleFor(name: string, aisle: string): Rule {
  const key = norm(name);
  const hit = RULES.find((rule) => rule.test.test(key));
  if (hit) return hit;
  return { test: /.*/, price: AISLE_FALLBACK[aisle] || 1.98, packQty: 1, packUnit: "count" };
}

const HOUSE = new Map<string, number>();

export function setHousePrices(rows: { name: string; price: number }[]) {
  HOUSE.clear();
  for (const row of rows) {
    const key = norm(row.name);
    if (key && row.price > 0) HOUSE.set(key, money(row.price));
  }
}

export function housePrice(name: string) {
  return HOUSE.get(norm(name)) ?? null;
}

export function estimateLine(item: ShopNeed, storeId?: ShopStoreTotal["id"], paid: PaidHit[] = []) {
  const over = housePrice(item.name);
  if (over != null) {
    const mult = SHOP_STORES.find((store) => store.id === storeId)?.mult ?? 1;
    return money(over * mult);
  }
  const paidPrice = paid.length ? paidAmount(item.name, storeId, paid) : null;
  if (paidPrice != null) return paidPrice;
  const rule = ruleFor(item.name, item.aisle);
  const base = rule.price * packsFor(item.quantity || 1, item.unit || "item", rule);
  const mult = SHOP_STORES.find((store) => store.id === storeId)?.mult ?? 1;
  return money(base * mult);
}

export function estimateStores(items: ShopNeed[], paid: PaidHit[] = []): ShopStoreTotal[] {
  const open = items.filter((item) => !item.checked);
  const rows = SHOP_STORES.map((store) => ({
    id: store.id,
    name: store.name,
    total: money(open.reduce((sum, item) => sum + estimateLine(item, store.id, paid), 0)),
    cheapest: false,
  }));
  const low = Math.min(...rows.map((row) => row.total));
  if (!low) return rows;
  return rows.map((row) => ({ ...row, cheapest: row.total === low }));
}

const SKIP_COST = new Set(["salt", "pepper", "black pepper", "water", "ice"]);

export type RecipeMoney = { cook: number; shop: number };

export type IngredientMoney = { name: string; cost: number; paid: boolean };

export function moneyNameSkipped(skipped: string[], name: string) {
  const n = norm(name);
  return Boolean(n) && skipped.some((row) => norm(row) === n);
}

function costLines(
  ingredients: { name: string; quantity: number; unit: string; aisle: string; optional?: boolean }[],
  skippedNames: string[] = [],
) {
  return ingredients.filter((ing) => !ing.optional && !SKIP_COST.has(norm(ing.name)) && !moneyNameSkipped(skippedNames, ing.name));
}

export function estimateIngredientMoney(
  ing: { name: string; quantity: number; unit: string; aisle: string; optional?: boolean },
  paid: PaidHit[] = [],
): IngredientMoney {
  if (ing.optional || SKIP_COST.has(norm(ing.name))) return { name: ing.name, cost: 0, paid: false };
  const hit = paid.length ? paidAmount(ing.name, undefined, paid) : null;
  const over = housePrice(ing.name);
  return { name: ing.name, cost: money(estimateLine(ing, undefined, paid)), paid: over == null && hit != null };
}

export function estimateRecipeLines(
  ingredients: { name: string; quantity: number; unit: string; aisle: string; optional?: boolean }[],
  paid: PaidHit[] = [],
): IngredientMoney[] {
  return ingredients.map((ing) => estimateIngredientMoney(ing, paid));
}

export function estimateRecipeMoney(
  ingredients: { name: string; quantity: number; unit: string; aisle: string; optional?: boolean }[],
  missingNames: string[] = [],
  paid: PaidHit[] = [],
  skippedNames: string[] = [],
): RecipeMoney {
  const lines = costLines(ingredients, skippedNames);
  const cook = money(lines.reduce((sum, ing) => sum + estimateLine(ing, undefined, paid), 0));
  const miss = new Set(missingNames.map((name) => name.toLowerCase()));
  const shop = money(lines.filter((ing) => miss.has(ing.name.toLowerCase())).reduce((sum, ing) => sum + estimateLine(ing, undefined, paid), 0));
  return { cook, shop };
}

export function formatShopMoney(n: number) {
  return n.toLocaleString(undefined, { style: "currency", currency: "USD" });
}

export function formatShopDollars(n: number) {
  return n.toFixed(2);
}

function money(n: number) {
  return Math.round(n * 100) / 100;
}
