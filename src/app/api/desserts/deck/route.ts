import { requireGuest } from "@/lib/auth";
import { dessertDeckFor, fillDessertImages, storedDessertImage } from "@/lib/desserts";
import { jsonError } from "@/lib/http";

export const maxDuration = 60;

export async function GET(request: Request) {
  try {
    const guest = await requireGuest();
    const category = new URL(request.url).searchParams.get("category") || undefined;
    const desserts = dessertDeckFor(guest.id, category);
    await fillDessertImages(desserts.slice(0, 4).map((dessert) => dessert.id));
    return Response.json({
      desserts: desserts.map((dessert) => ({ ...dessert, imageUrl: storedDessertImage(dessert.id) || dessert.imageUrl })),
    });
  } catch (error) {
    return jsonError(error);
  }
}
