import { z } from "zod";
import { requireGuest } from "@/lib/auth";
import { recordFoodSwipe } from "@/lib/foods";
import { jsonError } from "@/lib/http";

const bodySchema = z.object({
  ingredientId: z.number().int(),
  direction: z.enum(["like", "pass"]),
});

export async function POST(request: Request) {
  try {
    const guest = await requireGuest();
    const body = bodySchema.parse(await request.json());
    return Response.json(recordFoodSwipe(guest.id, body.ingredientId, body.direction));
  } catch (error) {
    return jsonError(error);
  }
}
