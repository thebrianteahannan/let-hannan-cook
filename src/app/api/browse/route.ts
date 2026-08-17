import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { listInterestedRecipes } from "@/lib/interested";
import { museumMineIds } from "@/lib/museum";
import { recipeNeedMany } from "@/lib/pantry";
import { latestPantryItems } from "@/lib/pantry-store";
import { listRecipePicks } from "@/lib/recipes";

export async function GET() {
  try {
    const guest = await requireGuest();
    const picks = listRecipePicks();
    const needs = recipeNeedMany(picks.map((row) => row.id), latestPantryItems(guest.id));
    return Response.json({
      recipes: picks.map((row) => {
        const need = needs.get(row.id);
        return {
          ...row,
          missing: need?.missing || [],
          cookCost: need?.cookCost ?? 0,
          shopCost: need?.shopCost ?? 0,
        };
      }),
      againIds: museumMineIds(guest.id),
      interestedIds: listInterestedRecipes(guest.id)
        .filter((row) => row.snapshotId == null)
        .map((row) => row.id),
      canMark: guest.isHost,
    });
  } catch (error) {
    return jsonError(error);
  }
}
