import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { recipeCatalogStats } from "@/lib/recipes";

export async function GET() {
  try {
    await requireGuest();
    return Response.json(recipeCatalogStats());
  } catch (error) {
    return jsonError(error);
  }
}
