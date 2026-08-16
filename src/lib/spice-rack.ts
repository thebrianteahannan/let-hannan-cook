import { getDb } from "@/lib/db";
import { dedupeItems } from "@/lib/pantry";
import { addItemsToLatest, latestSpiceItems, removeFromLatest } from "@/lib/pantry-store";

const COMMON = [
  "allspice",
  "anise",
  "basil",
  "bay leaves",
  "black pepper",
  "cardamom",
  "cayenne",
  "celery salt",
  "chili flakes",
  "chili powder",
  "cinnamon",
  "cloves",
  "coriander",
  "cumin",
  "curry powder",
  "dill",
  "fennel",
  "fenugreek",
  "five spice",
  "garam masala",
  "garlic powder",
  "ginger",
  "italian seasoning",
  "lemon pepper",
  "mustard seed",
  "nutmeg",
  "old bay",
  "onion powder",
  "oregano",
  "paprika",
  "parsley",
  "poultry seasoning",
  "red pepper flakes",
  "rosemary",
  "saffron",
  "sage",
  "salt",
  "smoked paprika",
  "star anise",
  "sumac",
  "taco seasoning",
  "thyme",
  "turmeric",
  "white pepper",
  "zaatar",
];

export function listSpiceRack() {
  return latestSpiceItems();
}

export function spiceCatalog() {
  const rows = getDb().prepare("SELECT name FROM ingredients WHERE aisle = 'spices' ORDER BY name").all() as { name: string }[];
  return dedupeItems([...rows.map((row) => row.name), ...COMMON]);
}

export function addSpices(raw: string[], guestId: number) {
  addItemsToLatest(guestId, raw, "spice");
  return listSpiceRack();
}

export function removeSpice(raw: string, guestId?: number) {
  removeFromLatest("spice", raw, guestId);
  return listSpiceRack();
}
