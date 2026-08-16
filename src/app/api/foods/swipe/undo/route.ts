import { requireGuest } from "@/lib/auth";
import { undoFoodSwipe } from "@/lib/foods";
import { jsonError } from "@/lib/http";

export async function POST() {
  try {
    const guest = await requireGuest();
    return Response.json(undoFoodSwipe(guest.id));
  } catch (error) {
    return jsonError(error);
  }
}
