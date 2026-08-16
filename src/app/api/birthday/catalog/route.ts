import { requireGuest } from "@/lib/auth";
import { searchBirthdayCatalog, type BirthdayKind } from "@/lib/birthday";
import { jsonError } from "@/lib/http";

const KINDS = new Set(["recipe", "dessert", "drink", "snack"]);

export async function GET(request: Request) {
  try {
    await requireGuest();
    const url = new URL(request.url);
    const kind = url.searchParams.get("kind") || "";
    if (!KINDS.has(kind)) return Response.json({ error: "Pick meals, desserts, drinks, or snacks" }, { status: 400 });
    const items = searchBirthdayCatalog(kind as BirthdayKind, url.searchParams.get("q") || "", url.searchParams.get("category") || "");
    return Response.json({ items });
  } catch (error) {
    return jsonError(error);
  }
}
