import { presentAllergies, recipeAllergy } from "@/lib/allergies";
import { includedOwners } from "@/lib/household";
import { listInterestedRecipes } from "@/lib/interested";
import { matchPantryRecipes, matchTogetherRecipes } from "@/lib/pantry";
import { latestFoodCreatedAt } from "@/lib/pantry-fresh";
import { bringHints, latestPantryItems, listPantrySnapshotsForViewer, pantryItemsForKitchen } from "@/lib/pantry-store";
import type { DishKind } from "@/lib/dish-kind";

function withBring<T extends { missing: string[] }>(recipes: T[], guestId: number) {
  const byName = new Map(bringHints(recipes.flatMap((row) => row.missing), guestId).map((hint) => [hint.name, hint.from]));
  return recipes.map((row) => ({
    ...row,
    bring: row.missing.filter((name) => byName.has(name)).map((name) => ({ name, from: byName.get(name) || "" })),
  }));
}

export function availableLists(guestId: number) {
  const owners = includedOwners(guestId);
  const pairing = owners.ids.length > 1;
  const pantry = latestPantryItems(guestId);
  const mineItems = pantryItemsForKitchen(guestId);
  const solos = pairing ? owners.ids.map((id) => pantryItemsForKitchen(id)) : [];
  const allergies = presentAllergies(guestId);
  const skip = (title: string, ings: string[]) => Boolean(recipeAllergy(title, ings, allergies));
  const fridge = listPantrySnapshotsForViewer("fridge", guestId);
  function listFor(kind: DishKind) {
    if (!pairing) return withBring(matchPantryRecipes(pantry, kind, skip, 40, guestId), guestId);
    return withBring(matchTogetherRecipes(mineItems, pantry, solos, kind, skip, 40, guestId), guestId);
  }
  return {
    meals: listFor("meal"),
    desserts: listFor("dessert"),
    sauces: listFor("sauce"),
    interestedIds: listInterestedRecipes(guestId)
      .filter((row) => row.snapshotId == null)
      .map((row) => row.id),
    foodUpdatedAt: latestFoodCreatedAt(fridge, guestId),
    pairing,
  };
}
