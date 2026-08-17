import { z } from "zod";
import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { recipeAllergyNow } from "@/lib/allergies";
import { matchPantryRecipes } from "@/lib/pantry";
import { bringHints, latestPantryItems } from "@/lib/pantry-store";

const bodySchema = z.object({
  snapshotId: z.number().int().positive().optional(),
  kind: z.enum(["meal", "sauce", "dessert"]).optional(),
});

export async function POST(request: Request) {
  try {
    const guest = await requireGuest();
    const body = bodySchema.parse(await request.json().catch(() => ({})));
    const pantry = latestPantryItems(guest.id);
    const recipes = matchPantryRecipes(pantry, body.kind || "meal", (title, ings) => Boolean(recipeAllergyNow(title, ings, guest.id)), 40, guest.id);
    const byName = new Map(bringHints(recipes.flatMap((row) => row.missing), guest.id).map((hint) => [hint.name, hint.from]));
    return Response.json({
      recipes: recipes.map((row) => ({
        ...row,
        bring: row.missing.filter((name) => byName.has(name)).map((name) => ({ name, from: byName.get(name) || "" })),
      })),
    });
  } catch (error) {
    return jsonError(error);
  }
}
