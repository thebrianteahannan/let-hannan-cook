import { requireHost } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { enrichMissingImages } from "@/lib/enrich";
import { photoGaps } from "@/lib/photo-gaps";

export const maxDuration = 180;

export async function GET() {
  try {
    await requireHost();
    return Response.json(photoGaps());
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST() {
  try {
    await requireHost();
    const filled = await enrichMissingImages();
    return Response.json({ ...photoGaps(), filled });
  } catch (error) {
    return jsonError(error);
  }
}
