import { requireGuest } from "@/lib/auth";
import { drinkDeckFor, fillDrinkImages, storedDrinkImage } from "@/lib/drinks";
import { jsonError } from "@/lib/http";

export const maxDuration = 60;

export async function GET(request: Request) {
  try {
    const guest = await requireGuest();
    const category = new URL(request.url).searchParams.get("category") || undefined;
    const drinks = drinkDeckFor(guest.id, category);
    await fillDrinkImages(drinks.slice(0, 8).map((drink) => drink.id));
    return Response.json({
      drinks: drinks.map((drink) => ({ ...drink, imageUrl: storedDrinkImage(drink.id) || drink.imageUrl })),
    });
  } catch (error) {
    return jsonError(error);
  }
}
