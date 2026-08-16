import { z } from "zod";
import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { addItemToLatestPantry } from "@/lib/pantry-store";
import { recipeMatchJson } from "@/lib/recipe-match";

export async function POST(request: Request) {
  try {
    const guest = await requireGuest();
    const body = z.object({ name: z.string().trim().min(1).max(80), recipeId: z.number().int().positive().optional() }).parse(await request.json());
    addItemToLatestPantry(guest.id, body.name);
    return Response.json({
      ok: true,
      match: body.recipeId ? recipeMatchJson(body.recipeId, guest.id) : null,
    });
  } catch (error) {
    return jsonError(error);
  }
}
