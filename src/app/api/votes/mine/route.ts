import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { isVoteKind, listMyVotes } from "@/lib/my-votes";

export async function GET(request: Request) {
  try {
    const guest = await requireGuest();
    const kind = new URL(request.url).searchParams.get("kind") || "recipes";
    if (!isVoteKind(kind)) return Response.json({ error: "Unknown vote list" }, { status: 400 });
    const mode = new URL(request.url).searchParams.get("mode") || "all";
    return Response.json({ votes: listMyVotes(guest.id, kind, mode) });
  } catch (error) {
    return jsonError(error);
  }
}
