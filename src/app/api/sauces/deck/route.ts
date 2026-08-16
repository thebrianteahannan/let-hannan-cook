import { requireGuest } from "@/lib/auth";
import { sauceDeckFor, fillSauceImages, storedSauceImage } from "@/lib/sauces";
import { jsonError } from "@/lib/http";

export const maxDuration = 60;

export async function GET(request: Request) {
  try {
    const guest = await requireGuest();
    const category = new URL(request.url).searchParams.get("category") || undefined;
    const sauces = sauceDeckFor(guest.id, category);
    await fillSauceImages(sauces.slice(0, 8).map((sauce) => sauce.id));
    return Response.json({
      sauces: sauces.map((sauce) => ({ ...sauce, imageUrl: storedSauceImage(sauce.id) || sauce.imageUrl })),
    });
  } catch (error) {
    return jsonError(error);
  }
}
