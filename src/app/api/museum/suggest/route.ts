import { requireGuest } from "@/lib/auth";
import { listCookedSuggestions } from "@/lib/cooked-suggest";
import { jsonError } from "@/lib/http";

export async function GET() {
  try {
    const guest = await requireGuest();
    return Response.json(listCookedSuggestions(guest.id));
  } catch (error) {
    return jsonError(error);
  }
}
