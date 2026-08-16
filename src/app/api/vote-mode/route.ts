import { z } from "zod";
import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { getVoteMode, isVoteMode, modeCounts, setVoteMode } from "@/lib/vote-mode";

const bodySchema = z.object({
  mode: z.string().refine(isVoteMode, "Unknown vote mode"),
});

export async function GET() {
  try {
    const guest = await requireGuest();
    return Response.json({ mode: getVoteMode(), counts: modeCounts(guest.id) });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const guest = await requireGuest();
    const body = bodySchema.parse(await request.json());
    return Response.json({ mode: setVoteMode(body.mode), counts: modeCounts(guest.id) });
  } catch (error) {
    return jsonError(error);
  }
}
