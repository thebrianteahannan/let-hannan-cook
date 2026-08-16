import { requireGuest } from "@/lib/auth";
import { undoDessertSwipe } from "@/lib/desserts";
import { jsonError } from "@/lib/http";

export async function POST() {
  try {
    const guest = await requireGuest();
    return Response.json(undoDessertSwipe(guest.id));
  } catch (error) {
    return jsonError(error);
  }
}
