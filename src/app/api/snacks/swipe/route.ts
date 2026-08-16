import { z } from "zod";
import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { recordSnackSwipe } from "@/lib/snacks";

const bodySchema = z.object({
  snackId: z.number().int(),
  direction: z.enum(["like", "pass"]),
});

export async function POST(request: Request) {
  try {
    const guest = await requireGuest();
    const body = bodySchema.parse(await request.json());
    return Response.json(recordSnackSwipe(guest.id, body.snackId, body.direction));
  } catch (error) {
    return jsonError(error);
  }
}
