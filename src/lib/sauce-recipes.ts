import { getDb } from "@/lib/db";
import { dishKindOf } from "@/lib/dish-kind";

type SauceIng = { name: string; quantity: number; unit: string; aisle: string };
type HouseSauce = {
  title: string;
  summary: string;
  instructions: string;
  cookTimeMin: number;
  cuisine: string;
  ingredients: SauceIng[];
};

function s(title: string, summary: string, instructions: string, cookTimeMin: number, cuisine: string, ingredients: SauceIng[]): HouseSauce {
  return { title, summary, instructions, cookTimeMin, cuisine, ingredients };
}

const HOUSE_SAUCES: HouseSauce[] = [
  s("Basil pesto", "Basil, nuts, cheese, and oil — the green sauce for pasta or toast.", "Pulse basil, garlic, and pine nuts.\nStream in olive oil.\nFold in parmesan and salt.\nLoosen with a spoon of water if it is too thick.", 10, "italian", [
    { name: "basil", quantity: 2, unit: "cups", aisle: "produce" },
    { name: "garlic", quantity: 2, unit: "cloves", aisle: "produce" },
    { name: "pine nuts", quantity: 0.25, unit: "cup", aisle: "pantry" },
    { name: "parmesan", quantity: 0.5, unit: "cup", aisle: "dairy" },
    { name: "olive oil", quantity: 0.5, unit: "cup", aisle: "pantry" },
    { name: "salt", quantity: 0.5, unit: "tsp", aisle: "spices" },
  ]),
  s("Chimichurri", "A sharp parsley sauce for steak, chicken, or roasted vegetables.", "Chop parsley, garlic, and oregano fine.\nStir with olive oil, vinegar, salt, and chili flake.\nLet it sit 10 minutes so the garlic calms down.", 15, "argentinian", [
    { name: "parsley", quantity: 1, unit: "cup", aisle: "produce" },
    { name: "garlic", quantity: 3, unit: "cloves", aisle: "produce" },
    { name: "oregano", quantity: 1, unit: "tsp", aisle: "spices" },
    { name: "olive oil", quantity: 0.5, unit: "cup", aisle: "pantry" },
    { name: "red wine vinegar", quantity: 3, unit: "tbsp", aisle: "pantry" },
    { name: "red pepper flakes", quantity: 0.5, unit: "tsp", aisle: "spices" },
    { name: "salt", quantity: 0.5, unit: "tsp", aisle: "spices" },
  ]),
  s("Simple marinara", "Tomatoes, garlic, and olive oil. Dinner if you have pasta.", "Warm olive oil and garlic until fragrant, not brown.\nAdd crushed tomatoes, salt, and a pinch of sugar.\nSimmer 15 minutes. Finish with basil if you have it.", 20, "italian", [
    { name: "crushed tomatoes", quantity: 28, unit: "oz", aisle: "pantry" },
    { name: "garlic", quantity: 3, unit: "cloves", aisle: "produce" },
    { name: "olive oil", quantity: 3, unit: "tbsp", aisle: "pantry" },
    { name: "basil", quantity: 0.25, unit: "cup", aisle: "produce" },
    { name: "salt", quantity: 1, unit: "tsp", aisle: "spices" },
    { name: "sugar", quantity: 0.5, unit: "tsp", aisle: "pantry" },
  ]),
  s("Garlic aioli", "Mayo with garlic and lemon. For fries, sandwiches, or roasted veg.", "Mash garlic with salt.\nStir into mayonnaise with lemon juice and olive oil.\nTaste and add more lemon if it needs a lift.", 5, "french", [
    { name: "mayonnaise", quantity: 0.5, unit: "cup", aisle: "pantry" },
    { name: "garlic", quantity: 2, unit: "cloves", aisle: "produce" },
    { name: "lemon", quantity: 0.5, unit: "whole", aisle: "produce" },
    { name: "olive oil", quantity: 1, unit: "tbsp", aisle: "pantry" },
    { name: "salt", quantity: 0.25, unit: "tsp", aisle: "spices" },
  ]),
  s("Lemon vinaigrette", "Oil, lemon, mustard. Salad in two minutes.", "Whisk lemon juice with mustard and salt.\nStream in olive oil until it looks creamy.\nPepper to taste.", 5, "french", [
    { name: "olive oil", quantity: 0.25, unit: "cup", aisle: "pantry" },
    { name: "lemon", quantity: 1, unit: "whole", aisle: "produce" },
    { name: "dijon mustard", quantity: 1, unit: "tsp", aisle: "pantry" },
    { name: "salt", quantity: 0.25, unit: "tsp", aisle: "spices" },
    { name: "black pepper", quantity: 0.25, unit: "tsp", aisle: "spices" },
  ]),
  s("Ranch dressing", "Buttermilk, herbs, and garlic. Dip or salad.", "Stir mayo, buttermilk, and a splash of vinegar.\nAdd garlic powder, onion powder, dill, and parsley.\nSalt and chill 10 minutes.", 10, "american", [
    { name: "mayonnaise", quantity: 0.5, unit: "cup", aisle: "pantry" },
    { name: "buttermilk", quantity: 0.25, unit: "cup", aisle: "dairy" },
    { name: "garlic powder", quantity: 0.5, unit: "tsp", aisle: "spices" },
    { name: "onion powder", quantity: 0.5, unit: "tsp", aisle: "spices" },
    { name: "dried dill", quantity: 0.5, unit: "tsp", aisle: "spices" },
    { name: "parsley", quantity: 1, unit: "tbsp", aisle: "produce" },
    { name: "salt", quantity: 0.25, unit: "tsp", aisle: "spices" },
  ]),
  s("Caesar dressing", "Anchovy, garlic, lemon, and cheese. For romaine.", "Mash anchovy and garlic.\nWhisk with lemon, mustard, and mayo or egg yolk.\nFinish with parmesan and black pepper.", 10, "american", [
    { name: "anchovy", quantity: 3, unit: "whole", aisle: "pantry" },
    { name: "garlic", quantity: 1, unit: "clove", aisle: "produce" },
    { name: "lemon", quantity: 1, unit: "whole", aisle: "produce" },
    { name: "dijon mustard", quantity: 1, unit: "tsp", aisle: "pantry" },
    { name: "mayonnaise", quantity: 0.25, unit: "cup", aisle: "pantry" },
    { name: "parmesan", quantity: 0.25, unit: "cup", aisle: "dairy" },
    { name: "olive oil", quantity: 2, unit: "tbsp", aisle: "pantry" },
  ]),
  s("Pan gravy", "The drippings in the roasting pan, thickened.", "Pour off extra fat, keep a few tablespoons.\nWhisk in flour and cook one minute.\nAdd stock and scrape the brown bits. Simmer until thick. Salt and pepper.", 15, "american", [
    { name: "flour", quantity: 3, unit: "tbsp", aisle: "pantry" },
    { name: "chicken stock", quantity: 2, unit: "cups", aisle: "pantry" },
    { name: "butter", quantity: 2, unit: "tbsp", aisle: "dairy" },
    { name: "salt", quantity: 0.5, unit: "tsp", aisle: "spices" },
    { name: "black pepper", quantity: 0.5, unit: "tsp", aisle: "spices" },
  ]),
  s("Pico de gallo", "Raw tomato salsa. Chips, tacos, eggs.", "Dice tomato, onion, and jalapeño.\nStir with cilantro, lime, and salt.\nLet it sit 5 minutes so the juice comes out.", 15, "mexican", [
    { name: "tomato", quantity: 3, unit: "whole", aisle: "produce" },
    { name: "onion", quantity: 0.5, unit: "whole", aisle: "produce" },
    { name: "jalapeno", quantity: 1, unit: "whole", aisle: "produce" },
    { name: "cilantro", quantity: 0.25, unit: "cup", aisle: "produce" },
    { name: "lime", quantity: 1, unit: "whole", aisle: "produce" },
    { name: "salt", quantity: 0.5, unit: "tsp", aisle: "spices" },
  ]),
  s("Salsa verde", "Tomatillos, chili, cilantro. For tacos or eggs.", "Broil tomatillos, onion, garlic, and jalapeño until blistered.\nBlend with cilantro, lime, and salt.\nAdd water if it is too thick.", 20, "mexican", [
    { name: "tomatillo", quantity: 1, unit: "lb", aisle: "produce" },
    { name: "onion", quantity: 0.5, unit: "whole", aisle: "produce" },
    { name: "garlic", quantity: 2, unit: "cloves", aisle: "produce" },
    { name: "jalapeno", quantity: 1, unit: "whole", aisle: "produce" },
    { name: "cilantro", quantity: 0.5, unit: "cup", aisle: "produce" },
    { name: "lime", quantity: 1, unit: "whole", aisle: "produce" },
    { name: "salt", quantity: 0.5, unit: "tsp", aisle: "spices" },
  ]),
  s("Tzatziki", "Yogurt, cucumber, garlic. For grilled meat or pita.", "Grate cucumber and squeeze out the water.\nStir into yogurt with garlic, lemon, olive oil, and salt.\nAdd dill if you have it.", 10, "greek", [
    { name: "yogurt", quantity: 1, unit: "cup", aisle: "dairy" },
    { name: "cucumber", quantity: 0.5, unit: "whole", aisle: "produce" },
    { name: "garlic", quantity: 1, unit: "clove", aisle: "produce" },
    { name: "lemon", quantity: 0.5, unit: "whole", aisle: "produce" },
    { name: "olive oil", quantity: 1, unit: "tbsp", aisle: "pantry" },
    { name: "dill", quantity: 1, unit: "tbsp", aisle: "produce" },
    { name: "salt", quantity: 0.5, unit: "tsp", aisle: "spices" },
  ]),
  s("Peanut sauce", "For satay, noodles, or a bowl of leftover chicken.", "Whisk peanut butter with soy sauce, lime, and a little sugar.\nLoosen with warm water.\nAdd garlic and chili flake.", 10, "thai", [
    { name: "peanut butter", quantity: 0.5, unit: "cup", aisle: "pantry" },
    { name: "soy sauce", quantity: 2, unit: "tbsp", aisle: "pantry" },
    { name: "lime", quantity: 1, unit: "whole", aisle: "produce" },
    { name: "brown sugar", quantity: 1, unit: "tbsp", aisle: "pantry" },
    { name: "garlic", quantity: 1, unit: "clove", aisle: "produce" },
    { name: "red pepper flakes", quantity: 0.25, unit: "tsp", aisle: "spices" },
  ]),
  s("Teriyaki sauce", "Soy, sugar, and ginger. Glaze or stir-fry.", "Simmer soy sauce, brown sugar, garlic, and ginger.\nStir a little cornstarch with water and thicken.\nUse warm.", 10, "japanese", [
    { name: "soy sauce", quantity: 0.5, unit: "cup", aisle: "pantry" },
    { name: "brown sugar", quantity: 3, unit: "tbsp", aisle: "pantry" },
    { name: "garlic", quantity: 2, unit: "cloves", aisle: "produce" },
    { name: "ginger", quantity: 1, unit: "tsp", aisle: "produce" },
    { name: "cornstarch", quantity: 1, unit: "tsp", aisle: "pantry" },
  ]),
  s("Weeknight BBQ sauce", "Ketchup, vinegar, brown sugar. For chicken or a burger.", "Stir ketchup, vinegar, brown sugar, Worcestershire, and smoked paprika.\nSimmer 5 minutes. Salt to taste.", 10, "american", [
    { name: "ketchup", quantity: 1, unit: "cup", aisle: "pantry" },
    { name: "apple cider vinegar", quantity: 2, unit: "tbsp", aisle: "pantry" },
    { name: "brown sugar", quantity: 2, unit: "tbsp", aisle: "pantry" },
    { name: "worcestershire", quantity: 1, unit: "tbsp", aisle: "pantry" },
    { name: "smoked paprika", quantity: 1, unit: "tsp", aisle: "spices" },
    { name: "garlic powder", quantity: 0.5, unit: "tsp", aisle: "spices" },
  ]),
  s("Honey mustard", "Two pantry bottles and a pinch of salt.", "Stir mustard with honey and a splash of vinegar or lemon.\nAdd salt. Thin with water if it is too stiff.", 5, "american", [
    { name: "dijon mustard", quantity: 0.25, unit: "cup", aisle: "pantry" },
    { name: "honey", quantity: 3, unit: "tbsp", aisle: "pantry" },
    { name: "apple cider vinegar", quantity: 1, unit: "tsp", aisle: "pantry" },
    { name: "salt", quantity: 0.25, unit: "tsp", aisle: "spices" },
  ]),
  s("Alfredo sauce", "Butter, cream, and parmesan. Toss with hot pasta.", "Melt butter, add cream, and simmer until it coats a spoon.\nTake off the heat and stir in parmesan.\nSalt, pepper, and a little pasta water if it tightens.", 15, "italian", [
    { name: "butter", quantity: 4, unit: "tbsp", aisle: "dairy" },
    { name: "heavy cream", quantity: 1, unit: "cup", aisle: "dairy" },
    { name: "parmesan", quantity: 1, unit: "cup", aisle: "dairy" },
    { name: "garlic", quantity: 1, unit: "clove", aisle: "produce" },
    { name: "black pepper", quantity: 0.5, unit: "tsp", aisle: "spices" },
    { name: "salt", quantity: 0.25, unit: "tsp", aisle: "spices" },
  ]),
  s("Pizza sauce", "A no-cook tomato sauce for a weeknight pie.", "Stir crushed tomatoes with olive oil, garlic, oregano, and salt.\nTaste. Use as-is, or simmer 10 minutes if you want it thicker.", 10, "italian", [
    { name: "crushed tomatoes", quantity: 15, unit: "oz", aisle: "pantry" },
    { name: "olive oil", quantity: 2, unit: "tbsp", aisle: "pantry" },
    { name: "garlic", quantity: 2, unit: "cloves", aisle: "produce" },
    { name: "oregano", quantity: 1, unit: "tsp", aisle: "spices" },
    { name: "salt", quantity: 0.5, unit: "tsp", aisle: "spices" },
  ]),
  s("Romesco", "Roasted peppers, tomato, nuts. For fish or vegetables.", "Blend roasted red peppers with tomato, garlic, almonds, oil, and vinegar.\nSalt. Add a splash of water if the blender stalls.", 15, "spanish", [
    { name: "roasted red peppers", quantity: 1, unit: "cup", aisle: "pantry" },
    { name: "tomato", quantity: 1, unit: "whole", aisle: "produce" },
    { name: "garlic", quantity: 2, unit: "cloves", aisle: "produce" },
    { name: "almonds", quantity: 0.25, unit: "cup", aisle: "pantry" },
    { name: "olive oil", quantity: 0.25, unit: "cup", aisle: "pantry" },
    { name: "red wine vinegar", quantity: 1, unit: "tbsp", aisle: "pantry" },
    { name: "salt", quantity: 0.5, unit: "tsp", aisle: "spices" },
  ]),
  s("Garlic butter sauce", "For shrimp, bread, or vegetables.", "Melt butter with minced garlic on low heat.\nAdd lemon and parsley. Salt. Do not brown the garlic.", 8, "french", [
    { name: "butter", quantity: 6, unit: "tbsp", aisle: "dairy" },
    { name: "garlic", quantity: 4, unit: "cloves", aisle: "produce" },
    { name: "lemon", quantity: 0.5, unit: "whole", aisle: "produce" },
    { name: "parsley", quantity: 2, unit: "tbsp", aisle: "produce" },
    { name: "salt", quantity: 0.25, unit: "tsp", aisle: "spices" },
  ]),
  s("Soy ginger sauce", "A quick stir-fry sauce from the pantry.", "Stir soy sauce, vinegar, sugar, garlic, and ginger.\nAdd a little cornstarch if you want it glossy in the pan.", 5, "chinese", [
    { name: "soy sauce", quantity: 0.25, unit: "cup", aisle: "pantry" },
    { name: "rice vinegar", quantity: 1, unit: "tbsp", aisle: "pantry" },
    { name: "brown sugar", quantity: 1, unit: "tbsp", aisle: "pantry" },
    { name: "garlic", quantity: 2, unit: "cloves", aisle: "produce" },
    { name: "ginger", quantity: 1, unit: "tsp", aisle: "produce" },
    { name: "cornstarch", quantity: 1, unit: "tsp", aisle: "pantry" },
  ]),
  s("Hollandaise", "Butter, yolks, and lemon. For eggs or asparagus.", "Whisk yolks with lemon over a low simmer until thick.\nStream in melted butter while whisking.\nSalt. Add a spoon of warm water if it is too tight.", 15, "french", [
    { name: "egg yolks", quantity: 3, unit: "whole", aisle: "dairy" },
    { name: "butter", quantity: 8, unit: "tbsp", aisle: "dairy" },
    { name: "lemon", quantity: 0.5, unit: "whole", aisle: "produce" },
    { name: "salt", quantity: 0.25, unit: "tsp", aisle: "spices" },
  ]),
  s("Tahini sauce", "For falafel, roasted vegetables, or a grain bowl.", "Stir tahini with lemon, garlic, and salt.\nLoosen with cold water until it is pourable.\nIt will seize, then smooth out.", 5, "middle eastern", [
    { name: "tahini", quantity: 0.5, unit: "cup", aisle: "pantry" },
    { name: "lemon", quantity: 1, unit: "whole", aisle: "produce" },
    { name: "garlic", quantity: 1, unit: "clove", aisle: "produce" },
    { name: "salt", quantity: 0.5, unit: "tsp", aisle: "spices" },
  ]),
  s("Tartar sauce", "Mayo, pickle, and lemon. For fish, fries, or a crab cake.", "Stir mayonnaise with chopped pickle or relish.\nAdd lemon, a little onion, mustard, and dill if you have it.\nSalt. Chill 10 minutes so it tastes like tartar, not just mayo.", 5, "american", [
    { name: "mayonnaise", quantity: 0.5, unit: "cup", aisle: "pantry" },
    { name: "pickle relish", quantity: 2, unit: "tbsp", aisle: "pantry" },
    { name: "lemon", quantity: 0.5, unit: "whole", aisle: "produce" },
    { name: "onion", quantity: 1, unit: "tbsp", aisle: "produce" },
    { name: "dijon mustard", quantity: 1, unit: "tsp", aisle: "pantry" },
    { name: "dill", quantity: 1, unit: "tsp", aisle: "produce" },
    { name: "salt", quantity: 0.25, unit: "tsp", aisle: "spices" },
  ]),
];

function upsertIngredient(name: string, aisle: string) {
  const db = getDb();
  const key = name.trim().toLowerCase();
  db.prepare("INSERT OR IGNORE INTO ingredients (name, aisle) VALUES (?, ?)").run(key, aisle);
  return (db.prepare("SELECT id FROM ingredients WHERE name = ?").get(key) as { id: number }).id;
}

let sauceAt = 0;

export function ensureHouseSauceRecipes() {
  if (Date.now() - sauceAt < 8000) return;
  sauceAt = Date.now();
  const db = getDb();
  const rows = db.prepare("SELECT id, title, dish_kind AS dishKind FROM recipes").all() as { id: number; title: string; dishKind: string }[];
  const tag = db.prepare("UPDATE recipes SET dish_kind = 'sauce' WHERE id = ?");
  for (const row of rows) {
    if (row.dishKind !== "sauce" && dishKindOf(row.title) === "sauce") tag.run(row.id);
  }
  const insertRecipe = db.prepare(
    `INSERT INTO recipes (title, summary, instructions, image_path, image_url, source_name, source_url, feed_name, cook_time_min, servings, cuisine, protein, active, dish_kind)
     VALUES (?, ?, ?, ?, '', 'House pack', '', 'Homemade sauces', ?, 4, ?, 'veg', 1, 'sauce')`,
  );
  const insertRi = db.prepare(
    "INSERT OR IGNORE INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit, optional) VALUES (?, ?, ?, ?, 0)",
  );
  for (const recipe of HOUSE_SAUCES) {
    if (db.prepare("SELECT id FROM recipes WHERE title = ?").get(recipe.title)) continue;
    const result = insertRecipe.run(
      recipe.title,
      recipe.summary,
      recipe.instructions,
      recipe.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      recipe.cookTimeMin,
      recipe.cuisine,
    );
    const id = Number(result.lastInsertRowid);
    for (const ing of recipe.ingredients) insertRi.run(id, upsertIngredient(ing.name, ing.aisle), ing.quantity, ing.unit);
  }
  db.prepare(
    "INSERT OR IGNORE INTO cook_sources (name, url, kind, guest_id, created_at) VALUES ('Sauce recipes', '', 'company', null, datetime('now'))",
  ).run();
}

export const SAUCE_QUERIES = [
  "pesto",
  "chimichurri",
  "hollandaise",
  "marinara sauce",
  "alfredo sauce",
  "salsa",
  "gravy",
  "vinaigrette",
  "aioli",
  "romesco",
  "tzatziki",
  "teriyaki sauce",
  "bbq sauce",
  "pizza sauce",
  "ranch dressing",
  "tartar sauce",
];
