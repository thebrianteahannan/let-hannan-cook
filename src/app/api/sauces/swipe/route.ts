import { z } from "zod";
import { requireGuest } from "@/lib/auth";
import { recordSauceSwipe } from "@/lib/sauces";
import { jsonError } from "@/lib/http";

const bodySchema = z.object({
  sauceId: z.number().int(),
  direction: z.enum(["like", "pass"]),
});

export async function POST(request: Request) {
  try {
    const guest = await requireGuest();
    const body = bodySchema.parse(await request.json());
    return Response.json(recordSauceSwipe(guest.id, body.sauceId, body.direction));
  } catch (error) {
    return jsonError(error);
  }
}
