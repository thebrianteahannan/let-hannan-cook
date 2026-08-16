export const COMMON_ALLERGIES = ["peanuts", "tree nuts", "dairy", "eggs", "gluten", "shellfish", "fish", "soy", "sesame"];

const DAIRY = ["milk", "cheese", "cheddar", "parmesan", "pecorino", "butter", "cream", "yogurt", "whey", "mozzarella", "ricotta", "dairy"];
const NUTS = ["almond", "walnut", "cashew", "pecan", "pistachio", "hazelnut", "macadamia", "pine nut"];
const SHELLFISH = ["shrimp", "prawn", "crab", "lobster", "crawfish", "clam", "mussel", "oyster", "scallop", "shellfish"];
const GLUTEN = ["wheat", "flour", "bread", "pasta", "spaghetti", "barley", "rye", "couscous", "noodle", "gluten"];

const GROUPS: Record<string, string[]> = {
  peanut: ["peanut", "peanuts", "peanut butter"],
  peanuts: ["peanut", "peanuts", "peanut butter"],
  "peanut butter": ["peanut", "peanuts", "peanut butter"],
  milk: DAIRY,
  dairy: DAIRY,
  lactose: DAIRY,
  egg: ["egg", "eggs", "mayonnaise", "aioli"],
  eggs: ["egg", "eggs", "mayonnaise", "aioli"],
  gluten: GLUTEN,
  wheat: GLUTEN,
  shellfish: SHELLFISH,
  shrimp: SHELLFISH,
  fish: ["fish", "salmon", "tuna", "cod", "anchovy", "sardine", "tilapia", "fish sauce"],
  soy: ["soy", "soya", "tofu", "edamame", "soy sauce"],
  sesame: ["sesame", "tahini"],
  "tree nut": NUTS,
  "tree nuts": NUTS,
  nut: ["peanut", "peanuts", ...NUTS],
  nuts: ["peanut", "peanuts", ...NUTS],
};

export type AllergyHit = { person: string; allergen: string };
export type AllergyPerson = { id: number; displayName: string; names: string[] };

export function tidyAllergy(raw: string) {
  return raw.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim().slice(0, 40);
}

function pad(text: string) {
  return ` ${text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;
}

function mentions(text: string, term: string) {
  const hay = pad(text);
  const needle = tidyAllergy(term);
  if (!needle) return false;
  if (hay.includes(` ${needle} `)) return true;
  if (!needle.endsWith("s") && hay.includes(` ${needle}s `)) return true;
  if (needle.endsWith("s") && hay.includes(` ${needle.slice(0, -1)} `)) return true;
  return false;
}

function termsFor(allergy: string) {
  const n = tidyAllergy(allergy);
  return GROUPS[n] || [n];
}

export function recipeAllergy(title: string, ingredients: string[], people: AllergyPerson[]): AllergyHit | null {
  const haystack = [title, ...ingredients];
  for (const person of people) {
    for (const allergen of person.names) {
      if (termsFor(allergen).some((term) => haystack.some((bit) => mentions(bit, term)))) {
        return { person: person.displayName, allergen };
      }
    }
  }
  return null;
}
