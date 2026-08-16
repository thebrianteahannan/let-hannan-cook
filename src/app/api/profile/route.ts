import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { guestProfile } from "@/lib/profile";

export async function GET() {
  try {
    const guest = await requireGuest();
    return Response.json(guestProfile(guest.id, guest.displayName));
  } catch (error) {
    return jsonError(error);
  }
}
