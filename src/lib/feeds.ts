import { getDb } from "@/lib/db";
import { dishKindOf, isSauceFeed, isSauceTitle } from "@/lib/dish-kind";
import { dishesForCook } from "@/lib/providers/chefs";
import { mealsFromForkify } from "@/lib/providers/forkify";
import { findMeal, searchMeals, searchMealsByLetter, type PublicMeal } from "@/lib/providers/themealdb";
import { FOOD_CREATORS, recipesForCreator } from "@/lib/food-creators";
import { ensureHouseSauceRecipes, SAUCE_QUERIES } from "@/lib/sauce-recipes";
import { kindOfFeed, publisherOf, type SourceKind } from "@/lib/source-kinds";
import { parseSourceSuggestion, type ParsedSource } from "@/lib/source-parse";

function upsertIngredient(name: string, aisle: string) {
  const db = getDb();
  const key = name.trim().toLowerCase();
  db.prepare("INSERT OR IGNORE INTO ingredients (name, aisle) VALUES (?, ?)").run(key, aisle);
  return (db.prepare("SELECT id FROM ingredients WHERE name = ?").get(key) as { id: number }).id;
}

function prettySource(cuisine: string) {
  const raw = cuisine.trim();
  if (!raw || raw === "other") return "TheMealDB";
  return raw.replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

function insertMeal(meal: PublicMeal, feedName: string, adopt = true) {
  const db = getDb();
  const kind = dishKindOf(meal.title, meal.category);
  const exists = db.prepare("SELECT id FROM recipes WHERE title = ?").get(meal.title) as { id: number } | undefined;
  if (exists) {
    if (kind === "sauce") db.prepare("UPDATE recipes SET dish_kind = 'sauce' WHERE id = ?").run(exists.id);
    if (kind === "dessert") db.prepare("UPDATE recipes SET dish_kind = 'dessert' WHERE id = ?").run(exists.id);
    if (!adopt) {
      if (meal.imageUrl) {
        db.prepare("UPDATE recipes SET image_url = CASE WHEN image_url = '' THEN ? ELSE image_url END, active = 1 WHERE id = ?").run(meal.imageUrl, exists.id);
      }
      return exists.id;
    }
    db.prepare("UPDATE recipes SET feed_name = ?, image_url = CASE WHEN image_url = '' THEN ? ELSE image_url END, active = 1 WHERE id = ?").run(
      feedName,
      meal.imageUrl,
      exists.id,
    );
    return exists.id;
  }
  const result = db
    .prepare(
      `INSERT INTO recipes (title, summary, instructions, image_path, image_url, source_name, source_url, feed_name, cook_time_min, servings, cuisine, protein, active, dish_kind)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    )
    .run(
      meal.title,
      meal.summary,
      meal.instructions,
      meal.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      meal.imageUrl,
      meal.sourceName,
      meal.sourceUrl,
      feedName,
      meal.cookTimeMin,
      meal.servings,
      meal.cuisine,
      meal.protein,
      kind,
    );
  const recipeId = Number(result.lastInsertRowid);
  const link = db.prepare(
    "INSERT OR IGNORE INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit, optional) VALUES (?, ?, ?, ?, 0)",
  );
  for (const ing of meal.ingredients) {
    link.run(recipeId, upsertIngredient(ing.name, ing.aisle), ing.quantity, ing.unit);
  }
  return recipeId;
}

export function addPublicMeal(meal: PublicMeal, feedName: string, adopt = false) {
  const exists = getDb().prepare("SELECT id FROM recipes WHERE title = ?").get(meal.title);
  return { id: insertMeal(meal, feedName, adopt), added: !exists };
}

async function collectMeals(name: string, skip: Set<string> = new Set()): Promise<PublicMeal[]> {
  const found = new Map<string, PublicMeal>();
  const add = (meals: PublicMeal[]) => {
    for (const meal of meals) {
      const key = meal.title.toLowerCase();
      if (skip.has(key) || found.has(key)) continue;
      found.set(key, meal);
      skip.add(key);
    }
  };
  add(await searchMeals(name));
  add(await mealsFromForkify(name, 8, skip));
  for (const dish of dishesForCook(name)) {
    const meal = await findMeal(dish);
    if (meal) add([meal]);
    add(await mealsFromForkify(dish, 4, skip));
    if (found.size >= 12) break;
  }
  if (found.size < 3) {
    const last = name.trim().split(/\s+/).pop() || name;
    add(await searchMeals(last));
    add(await mealsFromForkify(last, 6, skip));
  }
  return [...found.values()].slice(0, 16);
}

function existingTitles() {
  return new Set((getDb().prepare("SELECT lower(title) AS t FROM recipes").all() as { t: string }[]).map((row) => row.t));
}

export async function importCookFeed(name: string) {
  const feedName = name.trim().replace(/\s+/g, " ");
  if (feedName.length < 2) {
    const err = new Error("Enter a cook or dish name");
    (err as Error & { status: number }).status = 400;
    throw err;
  }
  const have = existingTitles();
  let meals = await collectMeals(feedName, have);
  if (isSauceFeed(feedName)) {
    meals = meals.filter((meal) => isSauceTitle(meal.title));
    if (meals.length < 6) {
      for (const extra of await collectSauceMeals(have)) {
        if (meals.some((meal) => meal.title.toLowerCase() === extra.title.toLowerCase())) continue;
        meals.push(extra);
        if (meals.length >= 16) break;
      }
    }
    meals = meals.slice(0, 16);
  }
  if (!meals.length) {
    const known = have.size ? await collectMeals(feedName) : [];
    if (known.length) return { feedName, added: 0, titles: [] as string[] };
    const err = new Error(`No public recipes found for ${feedName}. Try a well-known cook or a dish name.`);
    (err as Error & { status: number }).status = 404;
    throw err;
  }
  const titles = meals.map((meal) => {
    insertMeal(meal, feedName);
    return meal.title;
  });
  return { feedName, added: titles.length, titles };
}

function saveCookSource(parsed: ParsedSource, guestId: number | null) {
  const db = getDb();
  const existing = db.prepare("SELECT id, url FROM cook_sources WHERE name = ?").get(parsed.name) as
    | { id: number; url: string }
    | undefined;
  if (existing) {
    if (!existing.url && parsed.url) db.prepare("UPDATE cook_sources SET url = ? WHERE id = ?").run(parsed.url, existing.id);
    return;
  }
  db.prepare("INSERT INTO cook_sources (name, url, kind, guest_id, created_at) VALUES (?, ?, ?, ?, datetime('now'))").run(
    parsed.name,
    parsed.url,
    parsed.kind,
    guestId,
  );
}

export async function suggestCookSource(raw: string, guestId: number | null) {
  const parsed = parseSourceSuggestion(raw);
  saveCookSource(parsed, guestId);
  let added = 0;
  let titles: string[] = [];
  try {
    const result = await importCookFeed(parsed.name);
    added = result.added;
    titles = result.titles;
  } catch (error) {
    if ((error as { status?: number }).status !== 404) throw error;
  }
  const recipes = added === 1 ? "recipe" : "recipes";
  const note = parsed.social
    ? added
      ? `We don't copy recipes off YouTube or Instagram. Found ${added} public catalog ${recipes} for ${parsed.name}.`
      : `Saved ${parsed.name}. We don't copy recipes off YouTube or Instagram, and no public catalog recipes turned up yet.`
    : added
      ? `Added ${added} ${recipes} from ${parsed.name}.`
      : `Saved ${parsed.name}. No public recipes turned up yet.`;
  return { feedName: parsed.name, added, titles, kind: parsed.kind, url: parsed.url, social: parsed.social, saved: true, note };
}

export function listFeeds() {
  const feeds = getDb()
    .prepare(
      `SELECT feed_name AS name, COUNT(*) AS count
       FROM recipes WHERE active = 1
       GROUP BY feed_name
       ORDER BY CASE WHEN feed_name = 'House' THEN 0 ELSE 1 END, feed_name`,
    )
    .all() as { name: string; count: number }[];
  const have = new Set(feeds.map((row) => row.name.toLowerCase()));
  const extras = getDb().prepare("SELECT name FROM cook_sources").all() as { name: string }[];
  for (const row of extras) {
    if (have.has(row.name.toLowerCase())) continue;
    feeds.push({ name: row.name, count: 0 });
  }
  return feeds;
}

export function listFeedSources() {
  const rows = getDb()
    .prepare(
      `SELECT feed_name AS name, source_name AS sourceName, id, title, cuisine
       FROM recipes WHERE active = 1
       ORDER BY CASE WHEN feed_name = 'House' THEN 0 ELSE 1 END, feed_name, title`,
    )
    .all() as { name: string; sourceName: string; id: number; title: string; cuisine: string }[];
  type Group = {
    name: string;
    count: number;
    kind: SourceKind;
    pullable: boolean;
    via: "feed" | "publisher";
    url?: string;
    recipes: { id: number; title: string; cuisine: string }[];
  };
  const groups = new Map<string, Group>();
  function add(key: string, name: string, kind: SourceKind, pullable: boolean, via: "feed" | "publisher", row: { id: number; title: string; cuisine: string }) {
    const cur = groups.get(key) || { name, count: 0, kind, pullable, via, recipes: [] };
    if (cur.recipes.some((r) => r.id === row.id)) return;
    cur.count += 1;
    cur.recipes.push({ id: row.id, title: row.title, cuisine: row.cuisine });
    groups.set(key, cur);
  }
  for (const row of rows) {
    add(`feed:${row.name}`, row.name, kindOfFeed(row.name), row.name !== "House" && row.name !== "Homemade sauces", "feed", row);
  }
  const feeds = new Set([...groups.keys()].map((k) => k.slice(5).toLowerCase()));
  for (const row of rows) {
    const pub = publisherOf(row.sourceName || "");
    if (!pub || feeds.has(pub.name.toLowerCase())) continue;
    add(`${pub.kind}:${pub.name}`, pub.name, pub.kind, false, "publisher", row);
  }
  const catalog = rows.map((row) => ({ id: row.id, title: row.title, cuisine: row.cuisine, sourceName: row.sourceName }));
  for (const creator of FOOD_CREATORS) {
    if (feeds.has(creator.name.toLowerCase()) || groups.has(`person:${creator.name}`)) continue;
    const hits = recipesForCreator(creator, catalog);
    if (!hits.length) continue;
    for (const row of hits) add(`person:${creator.name}`, creator.name, "person", true, "publisher", row);
  }
  const extras = getDb().prepare("SELECT name, url, kind FROM cook_sources").all() as { name: string; url: string; kind: string }[];
  for (const row of extras) {
    const match = [...groups.values()].find((g) => g.name.toLowerCase() === row.name.toLowerCase());
    if (match) {
      if (row.url && !match.url) match.url = row.url;
      continue;
    }
    groups.set(`feed:${row.name}`, {
      name: row.name,
      count: 0,
      kind: row.kind === "website" ? "website" : kindOfFeed(row.name),
      pullable: true,
      via: "feed",
      url: row.url,
      recipes: [],
    });
  }
  return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name));
}

async function collectSauceMeals(skip: Set<string>): Promise<PublicMeal[]> {
  const found = new Map<string, PublicMeal>();
  for (const query of SAUCE_QUERIES) {
    const meals = [...(await searchMeals(query)), ...(await mealsFromForkify(query, 6, skip))];
    for (const meal of meals) {
      if (!isSauceTitle(meal.title)) continue;
      const key = meal.title.toLowerCase();
      if (skip.has(key) || found.has(key)) continue;
      found.set(key, meal);
    }
    if (found.size >= 16) break;
  }
  return [...found.values()];
}

export async function importSauceCatalog() {
  ensureHouseSauceRecipes();
  const have = existingTitles();
  let added = 0;
  for (const meal of await collectSauceMeals(have)) {
    const key = meal.title.toLowerCase();
    insertMeal(meal, "Sauce recipes", false);
    if (!have.has(key)) {
      have.add(key);
      added += 1;
    }
  }
  return { added };
}

export async function importAllPublicMeals() {
  const have = existingTitles();
  let added = 0;
  for (const letter of "abcdefghijklmnopqrstuvwxyz") {
    const meals = await searchMealsByLetter(letter);
    for (const meal of meals) {
      const key = meal.title.toLowerCase();
      insertMeal(meal, prettySource(meal.cuisine), false);
      if (!have.has(key)) {
        have.add(key);
        added += 1;
      }
    }
  }
  return { added };
}
