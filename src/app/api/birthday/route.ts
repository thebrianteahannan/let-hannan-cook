import { z } from "zod";
import { requireGuest } from "@/lib/auth";
import { birthdayPayload, setBirthday } from "@/lib/birthday";
import { jsonError } from "@/lib/http";

const patchSchema = z.object({
  birthdayMmdd: z.string().max(16),
});

export async function GET() {
  try {
    const guest = await requireGuest();
    return Response.json(birthdayPayload(guest.id));
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const guest = await requireGuest();
    const body = patchSchema.parse(await request.json());
    return Response.json(setBirthday(guest.id, body.birthdayMmdd));
  } catch (error) {
    return jsonError(error);
  }
}
