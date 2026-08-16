import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { undoSnackSwipe } from "@/lib/snacks";

export async function POST() {
  try {
    const guest = await requireGuest();
    return Response.json(undoSnackSwipe(guest.id));
  } catch (error) {
    return jsonError(error);
  }
}
