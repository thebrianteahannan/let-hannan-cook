import { requireGuest } from "@/lib/auth";
import { gardenCatalog } from "@/lib/garden";
import { jsonError } from "@/lib/http";

export async function GET() {
  try {
    await requireGuest();
    return Response.json({ catalog: gardenCatalog() });
  } catch (error) {
    return jsonError(error);
  }
}
