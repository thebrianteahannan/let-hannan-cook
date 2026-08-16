import { requireHost } from "@/lib/auth";
import { syncPublicCatalog } from "@/lib/catalog-sync";
import { jsonError } from "@/lib/http";

export const maxDuration = 300;

export async function POST() {
  try {
    await requireHost();
    return Response.json(await syncPublicCatalog(true));
  } catch (error) {
    return jsonError(error);
  }
}
