import { z } from "zod";
import { requireGuest, requireHost } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { splitReceiptPantry } from "@/lib/pantry-receipt";
import { addItemsToLatest } from "@/lib/pantry-store";
import { listReceipts, saveReceipt } from "@/lib/receipts";
import { spiceCatalog } from "@/lib/spice-rack";

const lineSchema = z.object({
  name: z.string().trim().min(1).max(48),
  price: z.number().min(0).max(500),
  quantity: z.number().positive().max(99).optional(),
  unit: z.string().trim().max(16).optional(),
});

const saveSchema = z.object({
  store: z.string().trim().max(48).optional(),
  boughtAt: z.string().trim().max(10).optional(),
  pantry: z.boolean().optional(),
  prices: z.boolean().optional(),
  source: z.string().trim().max(80).optional(),
  items: z.array(lineSchema).min(1).max(120),
});

export async function GET() {
  try {
    await requireHost();
    return Response.json({ receipts: listReceipts() });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireHost();
    const guest = await requireGuest();
    const body = saveSchema.parse(await request.json());
    const pantry = body.pantry !== false;
    const prices = body.prices !== false;
    if (!pantry && !prices) return Response.json({ error: "Pick pantry, prices, or both" }, { status: 400 });
    const saved = saveReceipt({
      guestId: guest.id,
      store: body.store || "",
      boughtAt: body.boughtAt || "",
      pantry,
      prices,
      source: body.source || "",
      items: body.items.map((row) => ({
        name: row.name,
        price: row.price,
        quantity: row.quantity || 1,
        unit: row.unit || "item",
      })),
    });
    if (pantry) {
      const split = splitReceiptPantry(
        saved.items.map((row) => row.name),
        spiceCatalog(),
      );
      if (split.fridge.length) addItemsToLatest(guest.id, split.fridge, "fridge", "receipt");
      if (split.pantry.length) addItemsToLatest(guest.id, split.pantry, "pantry", "receipt");
      if (split.spice.length) addItemsToLatest(guest.id, split.spice, "spice", "receipt");
    }
    return Response.json({ receipt: saved, receipts: listReceipts() });
  } catch (error) {
    return jsonError(error);
  }
}
