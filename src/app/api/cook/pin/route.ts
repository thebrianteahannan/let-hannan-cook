import { z } from "zod";
import { clearHostCookie, ensureAdminGuest, hostPin, readGuestId, setGuestCookie, setHostCookie } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { jsonError } from "@/lib/http";

const bodySchema = z.object({
  pin: z.string().trim().min(1),
});

export async function POST(request: Request) {
  try {
    const body = bodySchema.parse(await request.json());
    if (body.pin !== hostPin()) {
      return Response.json({ error: "Wrong PIN" }, { status: 403 });
    }
    await setHostCookie();
    const existing = await readGuestId();
    if (existing) {
      getDb().prepare("UPDATE guests SET is_host = 1 WHERE id = ?").run(existing);
    } else {
      await setGuestCookie(ensureAdminGuest());
    }
    return Response.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE() {
  try {
    await clearHostCookie();
    return Response.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
