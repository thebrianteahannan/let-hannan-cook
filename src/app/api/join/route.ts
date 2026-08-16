import { z } from "zod";
import { clearHostCookie, hostPin, setGuestCookie } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { listHousePeople, loginPerson } from "@/lib/people";

const bodySchema = z.object({
  guestId: z.number().int().positive(),
  pin: z.string().trim().regex(/^[0-9]$/, "Enter your one-digit code"),
});

export async function GET() {
  try {
    return Response.json({ people: listHousePeople(), adminPinLength: hostPin().replace(/\D/g, "").length || hostPin().length });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = bodySchema.parse(await request.json());
    const guest = loginPerson(body.guestId, body.pin);
    await setGuestCookie(guest.id);
    await clearHostCookie();
    return Response.json(guest);
  } catch (error) {
    return jsonError(error);
  }
}
