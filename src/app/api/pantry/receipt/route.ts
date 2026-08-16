import { z } from "zod";
import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { identifyReceipt } from "@/lib/receipt-vision";
import { splitReceiptPantry } from "@/lib/pantry-receipt";
import { addItemsToLatest } from "@/lib/pantry-store";
import { spiceCatalog } from "@/lib/spice-rack";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const mergeSchema = z.object({
  items: z.array(z.string().trim().min(1).max(48)).min(1).max(120),
});

async function readImages(files: File[]) {
  const images: string[] = [];
  for (const file of files.slice(0, 4)) {
    if (file.size > 12_000_000) {
      throw Object.assign(new Error("Each photo must be under 12MB"), { status: 400 });
    }
    images.push(Buffer.from(await file.arrayBuffer()).toString("base64"));
  }
  return images;
}

export async function POST(request: Request) {
  try {
    const guest = await requireGuest();
    const kind = request.headers.get("content-type") || "";
    if (kind.includes("multipart/form-data")) {
      const form = await request.formData();
      const photos = form.getAll("photos").filter((value): value is File => typeof value !== "string" && value.size > 0);
      const text = String(form.get("text") || "");
      if (!photos.length && !text.trim()) return Response.json({ error: "Add a photo or paste an order" }, { status: 400 });
      return Response.json(await identifyReceipt(photos.length ? await readImages(photos) : [], text));
    }
    const body = mergeSchema.parse(await request.json());
    const split = splitReceiptPantry(body.items, spiceCatalog());
    const fridge = split.fridge.length ? addItemsToLatest(guest.id, split.fridge, "fridge", "receipt") : null;
    const pantry = split.pantry.length ? addItemsToLatest(guest.id, split.pantry, "pantry", "receipt") : null;
    const spice = split.spice.length ? addItemsToLatest(guest.id, split.spice, "spice", "receipt") : null;
    return Response.json({
      fridge,
      pantry,
      food: fridge || pantry,
      spice,
      added: { fridge: split.fridge.length, pantry: split.pantry.length, spice: split.spice.length, food: split.food.length },
    });
  } catch (error) {
    return jsonError(error);
  }
}
