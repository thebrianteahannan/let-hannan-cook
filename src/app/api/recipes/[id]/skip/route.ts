import { z } from "zod";
import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { recipeMatchJson } from "@/lib/recipe-match";
import { recipeById } from "@/lib/recipes";
import { listRecipeSkips, setRecipeSkip } from "@/lib/recipe-skips";

const bodySchema = z.object({
  name: z.string().trim().min(1).max(80),
  skip: z.boolean(),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const guest = await requireGuest();
    const { id } = await context.params;
    const recipe = recipeById(Number(id));
    if (!recipe) {
      const err = new Error("Recipe not found");
      (err as Error & { status: number }).status = 404;
      throw err;
    }
    const body = bodySchema.parse(await request.json());
    setRecipeSkip(recipe.id, body.name, body.skip);
    return Response.json({
      skipped: listRecipeSkips(recipe.id),
      match: recipeMatchJson(recipe.id, guest.id),
    });
  } catch (error) {
    return jsonError(error);
  }
}
