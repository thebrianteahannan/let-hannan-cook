import { z } from "zod";
import { requireGuest, requireHost } from "@/lib/auth";
import { setRecipeActive } from "@/lib/catalog";
import { jsonError } from "@/lib/http";
import { recipeMatchJson } from "@/lib/recipe-match";
import { recipeById } from "@/lib/recipes";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const guest = await requireGuest();
    const { id } = await context.params;
    const recipe = recipeById(Number(id));
    if (!recipe) {
      const err = new Error("Recipe not found");
      (err as Error & { status: number }).status = 404;
      throw err;
    }
    return Response.json({
      recipe,
      match: recipeMatchJson(recipe.id, guest.id),
    });
  } catch (error) {
    return jsonError(error);
  }
}

const bodySchema = z.object({
  active: z.boolean(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireHost();
    const { id } = await context.params;
    const body = bodySchema.parse(await request.json());
    setRecipeActive(Number(id), body.active);
    return Response.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
