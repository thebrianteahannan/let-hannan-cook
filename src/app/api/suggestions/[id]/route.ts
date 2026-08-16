import { z } from "zod";
import { isHost, requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { applyHouseSuggestion } from "@/lib/house-suggest-apply";
import { getOpenSuggestion, setSuggestionStatus } from "@/lib/house-suggest-store";

const bodySchema = z.object({
  action: z.enum(["add", "skip"]),
});

function fail(message: string, status: number): never {
  const err = new Error(message);
  (err as Error & { status: number }).status = status;
  throw err;
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const guest = await requireGuest();
    const id = Number((await params).id);
    const body = bodySchema.parse(await request.json());
    const row = getOpenSuggestion(id);
    if (!row) fail("Suggestion not found", 404);
    const admin = guest.isHost || (await isHost());
    if (body.action === "add") {
      if (!admin) fail("Only a house admin can add a suggestion", 403);
      return Response.json(await applyHouseSuggestion(id));
    }
    if (!admin && row.guestId !== guest.id) fail("Only a house admin can skip someone else's suggestion", 403);
    return Response.json({ suggestions: setSuggestionStatus(id, "skipped") });
  } catch (error) {
    return jsonError(error);
  }
}
