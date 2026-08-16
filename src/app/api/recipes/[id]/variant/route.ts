import { z } from "zod";
import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { spawnVariant, updateVariant } from "@/lib/recipe-variant-store";

function needAdmin(ok: boolean) {
  if (ok) return;
  const err = new Error("Only a house admin can save a recipe version");
  (err as Error & { status: number }).status = 403;
  throw err;
}

const patchSchema = z.object({
  variantNote: z.string().max(80),
  title: z.string().trim().min(1).max(120),
  summary: z.string().max(800),
  instructions: z.string().max(12000),
  cookTimeMin: z.number().int().min(1).max(1440),
  servings: z.number().int().min(1).max(48),
  ingredients: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        quantity: z.number().positive(),
        unit: z.string().trim().min(1),
        optional: z.boolean().optional(),
      }),
    )
    .min(1),
});

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const guest = await requireGuest();
    needAdmin(guest.isHost);
    const { id } = await context.params;
    return Response.json({ recipe: spawnVariant(Number(id)) });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const guest = await requireGuest();
    needAdmin(guest.isHost);
    const { id } = await context.params;
    const body = patchSchema.parse(await request.json());
    return Response.json({ recipe: updateVariant(Number(id), body) });
  } catch (error) {
    return jsonError(error);
  }
}
