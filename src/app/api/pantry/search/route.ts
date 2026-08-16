import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { catalogIngredientNames } from "@/lib/pantry";
import { searchPantry } from "@/lib/pantry-search";
import { bringHints, itemWhereLabel, latestPantryParts } from "@/lib/pantry-store";

export async function GET(request: Request) {
  try {
    const guest = await requireGuest();
    const q = new URL(request.url).searchParams.get("q") || "";
    if (q.trim().length > 80) return Response.json({ error: "Keep the search shorter" }, { status: 400 });
    const parts = latestPantryParts(guest.id);
    const result = searchPantry(q, parts.food, parts.spices, catalogIngredientNames(), parts.garden);
    const tag = (rows: typeof result.matches) =>
      rows.map((row) => {
        const where = itemWhereLabel(row.name, guest.id);
        return { ...row, owner: where.owner, bringFrom: where.bringFrom };
      });
    return Response.json({
      ...result,
      matches: tag(result.matches),
      related: tag(result.related),
      substitutes: tag(result.substitutes),
      bring: bringHints(result.found ? [] : [result.query], guest.id),
      hasSnapshot: Boolean(parts.food.length || parts.spices.length || parts.garden.length),
      spiceCount: parts.spices.length,
    });
  } catch (error) {
    return jsonError(error);
  }
}
