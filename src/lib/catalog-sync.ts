import { importForkifyCatalog } from "@/lib/catalog-forkify";
import { importUnitoolsCatalog } from "@/lib/catalog-unitools";
import { getDb } from "@/lib/db";
import { importAllPublicMeals, importSauceCatalog } from "@/lib/feeds";
import { ensureFoods } from "@/lib/foods";
import { listPublicIngredients } from "@/lib/providers/themealdb";
import { ensureSnacks } from "@/lib/snacks";
import { ensureDrinks } from "@/lib/drinks";
import { ensureDesserts } from "@/lib/desserts";
import { ensureSauces } from "@/lib/sauces";
import { ensureDessertRecipes } from "@/lib/dessert-recipes";
import { ensureHouseSauceRecipes } from "@/lib/sauce-recipes";
import { ensureCategories } from "@/lib/categories";

const SYNC = "public-v1";
const FORKIFY = "forkify-v1";
const UNITOOLS = "unitools-v1";
const SAUCE = "sauce-recipes-v1";

function markDone(name: string) {
  getDb()
    .prepare("INSERT OR REPLACE INTO catalog_sync (name, finished_at) VALUES (?, ?)")
    .run(name, new Date().toISOString());
}

function syncNamed(name: string) {
  try {
    return Boolean(getDb().prepare("SELECT name FROM catalog_sync WHERE name = ?").get(name));
  } catch {
    return false;
  }
}

export function catalogSyncDone() {
  return syncNamed(SYNC) && syncNamed(FORKIFY) && syncNamed(UNITOOLS) && syncNamed(SAUCE);
}

export async function importPublicIngredients() {
  const rows = await listPublicIngredients();
  const db = getDb();
  const insert = db.prepare("INSERT OR IGNORE INTO ingredients (name, aisle) VALUES (?, ?)");
  let added = 0;
  for (const row of rows) {
    const before = db.prepare("SELECT id FROM ingredients WHERE name = ?").get(row.name);
    insert.run(row.name, row.aisle);
    if (!before) added += 1;
  }
  return { added };
}

let inflight: Promise<{ skipped: boolean; recipes: number; foods: number }> | null = null;

export async function syncPublicCatalog(force = false) {
  if (inflight) return inflight;
  inflight = runSync(force).finally(() => {
    inflight = null;
  });
  return inflight;
}

async function runSync(force: boolean) {
  ensureFoods();
  ensureSnacks();
  ensureDrinks();
  ensureDesserts();
  ensureSauces();
  ensureHouseSauceRecipes();
  ensureDessertRecipes();
  ensureCategories();
  const mealDone = syncNamed(SYNC);
  const forkDone = syncNamed(FORKIFY);
  const uniDone = syncNamed(UNITOOLS);
  const sauceDone = syncNamed(SAUCE);
  if (!force && mealDone && forkDone && uniDone && sauceDone) return { skipped: true, recipes: 0, foods: 0 };
  let foods = 0;
  let recipes = 0;
  if (force || !mealDone) {
    foods = (await importPublicIngredients()).added;
    recipes += (await importAllPublicMeals()).added;
    markDone(SYNC);
  }
  if (force || !uniDone) {
    recipes += (await importUnitoolsCatalog()).added;
    markDone(UNITOOLS);
  }
  if (force || !forkDone) {
    const fork = await importForkifyCatalog();
    recipes += fork.added;
    if (fork.complete) markDone(FORKIFY);
  }
  if (force || !sauceDone) {
    recipes += (await importSauceCatalog()).added;
    markDone(SAUCE);
  }
  console.log(`Public catalog: ${recipes} recipes, ${foods} foods`);
  return { skipped: false, recipes, foods };
}
