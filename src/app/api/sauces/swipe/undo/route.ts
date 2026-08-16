import { requireGuest } from "@/lib/auth";
import { undoSauceSwipe } from "@/lib/sauces";
import { jsonError } from "@/lib/http";

export async function POST() {
  try {
    const guest = await requireGuest();
    return Response.json(undoSauceSwipe(guest.id));
  } catch (error) {
    return jsonError(error);
  }
}
