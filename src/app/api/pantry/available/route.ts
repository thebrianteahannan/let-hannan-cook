import { requireGuest } from "@/lib/auth";
import { availableLists } from "@/lib/available-home";
import { jsonError } from "@/lib/http";

export async function GET() {
  try {
    const guest = await requireGuest();
    return Response.json({ ...availableLists(guest.id), canMark: guest.isHost });
  } catch (error) {
    return jsonError(error);
  }
}
