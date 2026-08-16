import { recipeNeed } from "@/lib/pantry";
import { bringHints, latestPantryItems } from "@/lib/pantry-store";
import { listPaidPrices } from "@/lib/receipts";
import { ingredientsFor } from "@/lib/recipes";
import { isSkipped } from "@/lib/recipe-skips";
import { estimateRecipeLines } from "@/lib/shop-prices";

export function recipeMatchJson(recipeId: number, viewerId?: number) {
  const need = recipeNeed(recipeId, latestPantryItems(viewerId));
  const shopMissing = need.missing.filter((name) => !isSkipped(need.skipped, name));
  return {
    have: need.have,
    missing: need.missing,
    canMake: need.missing.length === 0,
    cookCost: need.cookCost,
    shopCost: need.shopCost,
    bring: bringHints(shopMissing, viewerId),
    skipped: need.skipped,
    lines: estimateRecipeLines(ingredientsFor(recipeId), listPaidPrices()),
  };
}
