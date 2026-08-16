import { requireGuest } from "@/lib/auth";
import { fillFoodImages, storedFoodImage } from "@/lib/food-images";
import { foodDeckFor } from "@/lib/foods";
import { jsonError } from "@/lib/http";

export const maxDuration = 60;

export async function GET(request: Request) {
  try {
    const guest = await requireGuest();
    const aisle = new URL(request.url).searchParams.get("aisle") || undefined;
    const foods = foodDeckFor(guest.id, aisle);
    await fillFoodImages(foods.slice(0, 8).map((food) => food.id));
    return Response.json({
      foods: foods.map((food) => ({ ...food, imageUrl: storedFoodImage(food.id) || food.imageUrl })),
    });
  } catch (error) {
    return jsonError(error);
  }
}
