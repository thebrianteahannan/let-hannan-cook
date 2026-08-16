import { requireGuest } from "@/lib/auth";
import { boardData } from "@/lib/board";
import { jsonError } from "@/lib/http";
import { isVoteMode } from "@/lib/vote-mode";

export async function GET(request: Request) {
  try {
    await requireGuest();
    const requested = new URL(request.url).searchParams.get("mode") || "all";
    return Response.json(boardData(isVoteMode(requested) ? requested : "all"));
  } catch (error) {
    return jsonError(error);
  }
}
