import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { undoSwipe } from "@/lib/swipe";
import { isRecipeVoteMode, undoModeSwipe } from "@/lib/vote-mode";

export async function POST(request: Request) {
  try {
    const guest = await requireGuest();
    const mode = new URL(request.url).searchParams.get("mode") || "";
    if (isRecipeVoteMode(mode)) return Response.json(undoModeSwipe(guest.id, mode));
    return Response.json(undoSwipe(guest.id));
  } catch (error) {
    return jsonError(error);
  }
}
