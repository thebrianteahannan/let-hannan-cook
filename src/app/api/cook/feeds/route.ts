import { z } from "zod";
import { getGuest, requireHost } from "@/lib/auth";
import { listFeedSources, suggestCookSource } from "@/lib/feeds";
import { jsonError } from "@/lib/http";

const bodySchema = z.object({
  name: z.string().trim().min(2).max(200),
});

export async function GET() {
  try {
    await requireHost();
    return Response.json({ sources: listFeedSources() });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireHost();
    const guest = await getGuest();
    const body = bodySchema.parse(await request.json());
    return Response.json(await suggestCookSource(body.name, guest?.id ?? null));
  } catch (error) {
    return jsonError(error);
  }
}
