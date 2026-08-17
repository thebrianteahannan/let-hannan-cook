import { z } from "zod";
import { requireGuest } from "@/lib/auth";
import { allergiesByGuest, setAllergies, setEatingOn } from "@/lib/allergies";
import { eatStyleByGuest, setEatStyle } from "@/lib/eat-style-store";
import { listKitchens, setKitchenOn } from "@/lib/household";
import { jsonError } from "@/lib/http";
import { cookedCountsByOwner } from "@/lib/museum";
import { pantryCountsByOwner } from "@/lib/pantry-store";

function payload(guestId: number) {
  const counts = pantryCountsByOwner();
  const cooked = cookedCountsByOwner();
  const allergies = allergiesByGuest();
  const styles = eatStyleByGuest();
  const kitchens = listKitchens().map((kitchen) => {
    const n = counts.get(kitchen.id);
    const eat = styles.get(kitchen.id);
    return {
      ...kitchen,
      allergies: allergies.get(kitchen.id) || [],
      eatStyle: eat?.eatStyle || "",
      eatNote: eat?.eatNote || "",
      foodCount: n?.food ?? 0,
      spiceCount: n?.spice ?? 0,
      gardenCount: n?.garden ?? 0,
      cookedCount: cooked.get(kitchen.id) ?? 0,
    };
  });
  const mine = kitchens.find((kitchen) => kitchen.id === guestId);
  return {
    meId: guestId,
    collective: Boolean(mine?.kitchenOn),
    kitchens,
  };
}

export async function GET() {
  try {
    const guest = await requireGuest();
    return Response.json(payload(guest.id));
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const guest = await requireGuest();
    const body = z
      .object({
        collective: z.boolean().optional(),
        kitchenId: z.number().int().positive().optional(),
        kitchenOn: z.boolean().optional(),
        eatingId: z.number().int().positive().optional(),
        eatingOn: z.boolean().optional(),
        allergies: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
        eatStyle: z.string().max(20).optional(),
        eatNote: z.string().max(80).optional(),
      })
      .parse(await request.json());
    if (typeof body.collective === "boolean") setKitchenOn(guest.id, body.collective);
    if (body.kitchenId === guest.id && typeof body.kitchenOn === "boolean") setKitchenOn(guest.id, body.kitchenOn);
    if (body.eatingId && typeof body.eatingOn === "boolean") setEatingOn(body.eatingId, body.eatingOn);
    if (body.allergies !== undefined) setAllergies(guest.id, body.allergies);
    if (body.eatStyle !== undefined || body.eatNote !== undefined) setEatStyle(guest.id, body.eatStyle, body.eatNote);
    const kitchenOnly =
      (typeof body.collective === "boolean" || (body.kitchenId === guest.id && typeof body.kitchenOn === "boolean")) &&
      body.eatingId === undefined &&
      body.allergies === undefined &&
      body.eatStyle === undefined &&
      body.eatNote === undefined;
    if (kitchenOnly) {
      const kitchens = listKitchens();
      const mine = kitchens.find((kitchen) => kitchen.id === guest.id);
      return Response.json({ meId: guest.id, collective: Boolean(mine?.kitchenOn) });
    }
    return Response.json(payload(guest.id));
  } catch (error) {
    return jsonError(error);
  }
}
