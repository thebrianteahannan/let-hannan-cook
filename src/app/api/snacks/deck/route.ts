import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { fillSnackImages, snackDeckFor, storedSnackImage } from "@/lib/snacks";

export const maxDuration = 60;

export async function GET(request: Request) {
  try {
    const guest = await requireGuest();
    const category = new URL(request.url).searchParams.get("category") || undefined;
    const snacks = snackDeckFor(guest.id, category);
    await fillSnackImages(snacks.slice(0, 8).map((snack) => snack.id));
    return Response.json({
      snacks: snacks.map((snack) => ({ ...snack, imageUrl: storedSnackImage(snack.id) || snack.imageUrl })),
    });
  } catch (error) {
    return jsonError(error);
  }
}
