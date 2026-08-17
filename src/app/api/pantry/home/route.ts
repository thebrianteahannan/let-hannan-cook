import { requireGuest } from "@/lib/auth";
import { gardenCatalog } from "@/lib/garden";
import { jsonError } from "@/lib/http";
import { catalogIngredientNames } from "@/lib/pantry";
import { listPantrySnapshotsForViewer } from "@/lib/pantry-store";
import { spiceCatalog } from "@/lib/spice-rack";

export async function GET() {
  try {
    const guest = await requireGuest();
    return Response.json({
      guestId: guest.id,
      catalog: catalogIngredientNames(),
      spiceCatalog: spiceCatalog(),
      gardenCatalog: gardenCatalog(),
      fridge: listPantrySnapshotsForViewer("fridge", guest.id),
      pantry: listPantrySnapshotsForViewer("pantry", guest.id),
      spices: listPantrySnapshotsForViewer("spice", guest.id),
      garden: listPantrySnapshotsForViewer("garden", guest.id),
    });
  } catch (error) {
    return jsonError(error);
  }
}
