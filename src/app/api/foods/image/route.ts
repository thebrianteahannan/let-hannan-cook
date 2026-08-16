import { requireGuest } from "@/lib/auth";
import { resolveFoodImage } from "@/lib/food-images";
import { jsonError } from "@/lib/http";

export const maxDuration = 30;

export async function GET(request: Request) {
  try {
    await requireGuest();
    const name = new URL(request.url).searchParams.get("name") || "";
    return Response.json({ imageUrl: await resolveFoodImage(name) });
  } catch (error) {
    return jsonError(error);
  }
}
