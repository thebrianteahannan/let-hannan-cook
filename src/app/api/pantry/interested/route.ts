import { z } from "zod";
import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { listInterestedRecipes, markInterested, setCookOn, setOnMenu, unmarkInterested } from "@/lib/interested";

const bodySchema = z.object({
  recipeId: z.number().int().positive(),
  snapshotId: z.number().int().positive().nullable().optional(),
  missing: z.array(z.string().trim().min(1)).max(80).optional(),
  source: z.enum(["museum", "recipes", "pantry"]).optional(),
  cookOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  onMenu: z.boolean().optional(),
});

function needAdmin(isAdmin: boolean) {
  if (isAdmin) return;
  const err = new Error("Only a house admin can add to the Menu");
  (err as Error & { status: number }).status = 403;
  throw err;
}

export async function GET() {
  try {
    const guest = await requireGuest();
    return Response.json({ recipes: listInterestedRecipes(guest.id), canMark: guest.isHost, meId: guest.id });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const guest = await requireGuest();
    needAdmin(guest.isHost);
    const body = bodySchema.parse(await request.json());
    return Response.json({
      recipe: markInterested(guest.id, body.recipeId, body.snapshotId ?? null, body.missing, body.source),
      canMark: true,
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const guest = await requireGuest();
    const body = bodySchema.parse(await request.json());
    if (body.onMenu !== undefined) {
      needAdmin(guest.isHost);
      return Response.json({
        recipe: setOnMenu(body.recipeId, body.snapshotId ?? null, body.onMenu),
        canMark: true,
      });
    }
    if (body.cookOn === undefined) return Response.json({ error: "Nothing to update" }, { status: 400 });
    return Response.json({
      recipe: setCookOn(body.recipeId, body.snapshotId ?? null, body.cookOn),
      canMark: guest.isHost,
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const guest = await requireGuest();
    needAdmin(guest.isHost);
    const body = bodySchema.parse(await request.json());
    unmarkInterested(body.recipeId, body.snapshotId ?? null);
    return Response.json({ ok: true, canMark: true });
  } catch (error) {
    return jsonError(error);
  }
}
