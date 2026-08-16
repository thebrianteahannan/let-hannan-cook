import { requireGuest } from "@/lib/auth";
import { resolveDessertImage } from "@/lib/desserts";
import { jsonError } from "@/lib/http";

export const maxDuration = 30;

export async function GET(request: Request) {
  try {
    await requireGuest();
    const name = new URL(request.url).searchParams.get("name") || "";
    return Response.json({ imageUrl: await resolveDessertImage(name) });
  } catch (error) {
    return jsonError(error);
  }
}
