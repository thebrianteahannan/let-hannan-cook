const SHELF = /\b(canned|can of|jarred|dry|dried|pasta|rice|flour|sugar|oil|vinegar|cereal|cracker|chip|bean|lentil|broth|stock|onion|potato|garlic|shallot|ginger|squash|pumpkin|yam)\b/i;
const FRIDGE =
  /\b(milk|half.?and.?half|cream|yogurt|kefir|buttermilk|cheese|butter|eggs?|leftovers?|juice|kombucha|tofu|tempeh|bacon|sausage|hot dogs?|ham|deli|turkey|chicken|beef|pork|steak|salmon|shrimp|fish|cod|tilapia|lettuce|spinach|kale|arugula|salad|berr|grape|melon|hummus|sour cream|cottage|ricotta|mozzarella|cheddar|parmesan|mayo|mayonnaise|pesto|guacamole|salsa|pickle|kimchi|sauerkraut|frozen|ice cream|gelato)\b/i;
const PRODUCE =
  /\b(tomato|cucumber|pepper|carrot|celery|broccoli|cauliflower|zucchini|mushroom|avocado|apple|orange|lemon|lime|pear|peach|plum|cabbage|asparagus|herb|cilantro|parsley|basil|mint|dill)\b/i;

export function isFridgeItem(name: string) {
  const n = name.trim().toLowerCase();
  if (!n) return false;
  if (SHELF.test(n)) return false;
  return FRIDGE.test(n) || PRODUCE.test(n);
}

export function splitReceiptPantry(names: string[], spiceNames: string[]) {
  const spices = new Set(spiceNames.map((name) => name.trim().toLowerCase()).filter(Boolean));
  const fridge: string[] = [];
  const pantry: string[] = [];
  const spice: string[] = [];
  const seen = new Set<string>();
  for (const raw of names) {
    const name = raw.trim().toLowerCase();
    if (!name || seen.has(name)) continue;
    seen.add(name);
    if (spices.has(name)) spice.push(name);
    else if (isFridgeItem(name)) fridge.push(name);
    else pantry.push(name);
  }
  return { fridge, pantry, spice, food: [...fridge, ...pantry] };
}
