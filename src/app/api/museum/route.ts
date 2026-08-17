import { z } from "zod";
import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { listInterestedRecipes } from "@/lib/interested";
import { addToMuseum, cookedRatingFor, listMuseum, museumCatalog, museumMineIds, rateCooked, removeFromMuseum, reorderMuseum, setMuseumCookedOn } from "@/lib/museum";

const bodySchema = z.object({ recipeId: z.number().int().positive() });
const rateSchema = z.object({ recipeId: z.number().int().positive(), stars: z.number().int().min(1).max(5) });
const cookedOnSchema = z.object({
  recipeId: z.number().int().positive(),
  cookedOn: z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.null()]),
});
const orderSchema = z.object({ ids: z.array(z.number().int().positive()).min(1) });

export async function GET(request: Request) {
  try {
    const guest = await requireGuest();
    const id = Number(new URL(request.url).searchParams.get("recipeId") || 0);
    if (id) return Response.json(cookedRatingFor(id, guest.id));
    return Response.json({
      recipes: listMuseum(guest.id),
      catalog: museumCatalog(guest.id),
      mineIds: museumMineIds(guest.id),
      interestedIds: listInterestedRecipes(guest.id)
        .filter((row) => row.snapshotId == null)
        .map((row) => row.id),
      canMark: guest.isHost,
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const guest = await requireGuest();
    const body = bodySchema.parse(await request.json());
    return Response.json(addToMuseum(guest.id, body.recipeId));
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const guest = await requireGuest();
    const body = await request.json();
    if (body && typeof body === "object" && "cookedOn" in body) {
      const parsed = cookedOnSchema.parse(body);
      return Response.json(setMuseumCookedOn(guest.id, parsed.recipeId, parsed.cookedOn));
    }
    if (body && typeof body === "object" && "stars" in body) {
      const parsed = rateSchema.parse(body);
      return Response.json(rateCooked(guest.id, parsed.recipeId, parsed.stars));
    }
    const parsed = orderSchema.parse(body);
    return Response.json(reorderMuseum(guest.id, parsed.ids));
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const guest = await requireGuest();
    const body = bodySchema.parse(await request.json());
    return Response.json(removeFromMuseum(guest.id, body.recipeId));
  } catch (error) {
    return jsonError(error);
  }
}
