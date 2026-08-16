import { requireGuest } from "@/lib/auth";
import { undoDrinkSwipe } from "@/lib/drinks";
import { jsonError } from "@/lib/http";

export async function POST() {
  try {
    const guest = await requireGuest();
    return Response.json(undoDrinkSwipe(guest.id));
  } catch (error) {
    return jsonError(error);
  }
}
