import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { getVoteMode, isRecipeVoteMode, isVoteMode, modeDeck, modeRecipeIds } from "@/lib/vote-mode";

export async function GET(request: Request) {
  try {
    const guest = await requireGuest();
    const params = new URL(request.url).searchParams;
    const requested = params.get("mode") || "";
    const mode = isVoteMode(requested) ? requested : getVoteMode();
    const feed = params.get("feed") || undefined;
    const recipes = modeDeck(guest.id, mode, feed);
    const pool = isRecipeVoteMode(mode) ? modeRecipeIds(guest.id, mode).length : null;
    return Response.json({ recipes, mode, pool });
  } catch (error) {
    return jsonError(error);
  }
}
