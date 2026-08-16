import { requireGuest } from "@/lib/auth";
import { categoryDeckFor, fillCategoryImages, storedCategoryImage } from "@/lib/categories";
import { jsonError } from "@/lib/http";

export const maxDuration = 60;

export async function GET() {
  try {
    const guest = await requireGuest();
    const categories = categoryDeckFor(guest.id);
    await fillCategoryImages(categories.slice(0, 8).map((item) => item.id));
    return Response.json({
      categories: categories.map((item) => ({ ...item, imageUrl: storedCategoryImage(item.id) || item.imageUrl })),
    });
  } catch (error) {
    return jsonError(error);
  }
}
