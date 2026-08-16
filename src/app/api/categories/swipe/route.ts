import { z } from "zod";
import { requireGuest } from "@/lib/auth";
import { recordCategorySwipe } from "@/lib/categories";
import { jsonError } from "@/lib/http";

const bodySchema = z.object({
  categoryId: z.number().int(),
  direction: z.enum(["like", "pass"]),
});

export async function POST(request: Request) {
  try {
    const guest = await requireGuest();
    const body = bodySchema.parse(await request.json());
    return Response.json(recordCategorySwipe(guest.id, body.categoryId, body.direction));
  } catch (error) {
    return jsonError(error);
  }
}
