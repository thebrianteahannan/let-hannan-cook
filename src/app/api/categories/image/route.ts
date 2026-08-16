import { requireGuest } from "@/lib/auth";
import { resolveCategoryImage } from "@/lib/categories";
import { jsonError } from "@/lib/http";

export const maxDuration = 30;

export async function GET(request: Request) {
  try {
    await requireGuest();
    const name = new URL(request.url).searchParams.get("name") || "";
    return Response.json({ imageUrl: await resolveCategoryImage(name) });
  } catch (error) {
    return jsonError(error);
  }
}
