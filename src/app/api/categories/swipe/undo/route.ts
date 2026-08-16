import { requireGuest } from "@/lib/auth";
import { undoCategorySwipe } from "@/lib/categories";
import { jsonError } from "@/lib/http";

export async function POST() {
  try {
    const guest = await requireGuest();
    return Response.json(undoCategorySwipe(guest.id));
  } catch (error) {
    return jsonError(error);
  }
}
