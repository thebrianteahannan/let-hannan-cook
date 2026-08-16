import { z } from "zod";
import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { recordSwipe } from "@/lib/swipe";
import { isRecipeVoteMode, recordModeSwipe } from "@/lib/vote-mode";

const bodySchema = z.object({
  recipeId: z.number().int(),
  direction: z.enum(["like", "pass"]),
  mode: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const guest = await requireGuest();
    const body = bodySchema.parse(await request.json());
    if (isRecipeVoteMode(body.mode || "")) {
      return Response.json(recordModeSwipe(guest.id, body.recipeId, body.direction, body.mode as "available" | "cooking" | "cooked"));
    }
    return Response.json(recordSwipe(guest.id, body.recipeId, body.direction));
  } catch (error) {
    return jsonError(error);
  }
}
