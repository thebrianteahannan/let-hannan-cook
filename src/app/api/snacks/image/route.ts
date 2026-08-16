import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { resolveSnackImage } from "@/lib/snacks";

export const maxDuration = 30;

export async function GET(request: Request) {
  try {
    await requireGuest();
    const name = new URL(request.url).searchParams.get("name") || "";
    return Response.json({ imageUrl: await resolveSnackImage(name) });
  } catch (error) {
    return jsonError(error);
  }
}
