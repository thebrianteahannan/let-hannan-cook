import { getDb } from "@/lib/db";
import { dedupeItems } from "@/lib/pantry";

const COMMON = [
  "arugula",
  "basil",
  "bean",
  "blueberry",
  "carrot",
  "chives",
  "cilantro",
  "cucumber",
  "eggplant",
  "fig",
  "green onion",
  "jalapeno",
  "kale",
  "lemon",
  "lettuce",
  "lime",
  "mint",
  "oregano",
  "parsley",
  "pea",
  "pepper",
  "radish",
  "rosemary",
  "spinach",
  "strawberry",
  "thyme",
  "tomato",
  "cherry tomato",
  "zucchini",
];

export function gardenCatalog() {
  const rows = getDb().prepare("SELECT name FROM ingredients WHERE aisle = 'produce' ORDER BY name").all() as { name: string }[];
  return dedupeItems([...rows.map((row) => row.name), ...COMMON]);
}
