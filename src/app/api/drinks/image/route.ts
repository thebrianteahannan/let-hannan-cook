import { requireGuest } from "@/lib/auth";
import { resolveDrinkImage } from "@/lib/drinks";
import { jsonError } from "@/lib/http";

export const maxDuration = 30;

export async function GET(request: Request) {
  try {
    await requireGuest();
    const name = new URL(request.url).searchParams.get("name") || "";
    return Response.json({ imageUrl: await resolveDrinkImage(name) });
  } catch (error) {
    return jsonError(error);
  }
}
