import { z } from "zod";
import { requireGuest } from "@/lib/auth";
import { toggleBirthdayItem } from "@/lib/birthday";
import { jsonError } from "@/lib/http";

const bodySchema = z.object({
  kind: z.enum(["recipe", "dessert", "drink", "snack"]),
  itemId: z.number().int().positive(),
});

export async function POST(request: Request) {
  try {
    const guest = await requireGuest();
    const body = bodySchema.parse(await request.json());
    return Response.json(toggleBirthdayItem(guest.id, body.kind, body.itemId));
  } catch (error) {
    return jsonError(error);
  }
}
