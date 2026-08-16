import { z } from "zod";
import { requireGuest } from "@/lib/auth";
import { recordDessertSwipe } from "@/lib/desserts";
import { jsonError } from "@/lib/http";

const bodySchema = z.object({
  dessertId: z.number().int(),
  direction: z.enum(["like", "pass"]),
});

export async function POST(request: Request) {
  try {
    const guest = await requireGuest();
    const body = bodySchema.parse(await request.json());
    return Response.json(recordDessertSwipe(guest.id, body.dessertId, body.direction));
  } catch (error) {
    return jsonError(error);
  }
}
