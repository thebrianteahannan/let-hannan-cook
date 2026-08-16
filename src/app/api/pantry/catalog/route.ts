import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { catalogIngredientNames } from "@/lib/pantry";

export async function GET() {
  try {
    await requireGuest();
    return Response.json({ items: catalogIngredientNames() });
  } catch (error) {
    return jsonError(error);
  }
}
