import { z } from "zod";
import { requireGuest } from "@/lib/auth";
import { enrichMissingImages } from "@/lib/enrich";
import { listFeeds, suggestCookSource } from "@/lib/feeds";
import { jsonError } from "@/lib/http";

const bodySchema = z.object({
  name: z.string().trim().min(2).max(200),
});

export async function GET() {
  try {
    await requireGuest();
    void enrichMissingImages();
    return Response.json({ feeds: listFeeds() });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const guest = await requireGuest();
    const body = bodySchema.parse(await request.json());
    return Response.json(await suggestCookSource(body.name, guest.id));
  } catch (error) {
    return jsonError(error);
  }
}
