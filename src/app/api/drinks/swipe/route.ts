import { z } from "zod";
import { requireGuest } from "@/lib/auth";
import { recordDrinkSwipe } from "@/lib/drinks";
import { jsonError } from "@/lib/http";

const bodySchema = z.object({
  drinkId: z.number().int(),
  direction: z.enum(["like", "pass"]),
});

export async function POST(request: Request) {
  try {
    const guest = await requireGuest();
    const body = bodySchema.parse(await request.json());
    return Response.json(recordDrinkSwipe(guest.id, body.drinkId, body.direction));
  } catch (error) {
    return jsonError(error);
  }
}
