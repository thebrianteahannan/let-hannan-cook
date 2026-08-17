export type Direction = "like" | "pass";

export type FoodItem = {
  id: number;
  name: string;
  aisle: string;
  imageUrl: string;
};

export type IngredientLine = {
  name: string;
  quantity: number;
  unit: string;
  optional: boolean;
  aisle: string;
};

export type RecipeCard = {
  id: number;
  title: string;
  summary: string;
  instructions: string;
  imagePath: string;
  imageUrl: string;
  sourceName: string;
  sourceUrl: string;
  feedName: string;
  cookTimeMin: number;
  servings: number;
  cuisine: string;
  protein: string;
  ingredients: IngredientLine[];
  parentId?: number | null;
  variantNote?: string;
};

export type InterestedSource = "museum" | "recipes" | "pantry";

export type InterestedEntry = RecipeCard & {
  guestId: number | null;
  snapshotId: number | null;
  snapshotAt: string | null;
  source: InterestedSource;
  missing: string[];
  cookCost: number;
  shopCost: number;
  skipped?: string[];
  lines?: { name: string; cost: number; paid: boolean }[];
  bring?: { name: string; from: string }[];
  allergy?: { person: string; allergen: string };
  cookOn: string | null;
  onMenu: boolean;
  shares?: { name: string; pct: number }[];
  togetherPct?: number;
};

export type Guest = {
  id: number;
  displayName: string;
  isHost: boolean;
};

export type WeekRow = {
  id: number;
  startsOn: string;
  status: "open" | "locked" | "archived";
};

export type Popularity = {
  recipeId: number;
  likes: number;
  passes: number;
  ratio: number;
  pop: number;
  lastLikeAt: string | null;
};

export type CommonIngredient = {
  id: number;
  name: string;
  freq: number;
  weight: number;
};

export type WeekPick = {
  recipeId: number;
  title: string;
  rank: number;
  score: number;
  reason: string;
  cuisine: string;
  protein: string;
  imagePath: string;
  imageUrl: string;
};

export type ShoppingItem = {
  name: string;
  quantity: number;
  unit: string;
  aisle: string;
};

export type ShopLine = {
  name: string;
  quantity: number;
  unit: string;
  aisle: string;
  imageUrl: string;
  source: "needed" | "extra";
  recipes: string[];
  checked: boolean;
  addedBy?: string;
};

export type ShopCatalogItem = {
  name: string;
  aisle: string;
  imageUrl: string;
};

export type PlanResult =
  | {
      ok: true;
      common: CommonIngredient[];
      picks: WeekPick[];
    }
  | {
      ok: false;
      message: string;
      common: CommonIngredient[];
    };
