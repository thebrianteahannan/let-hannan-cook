import { z } from "zod";
import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { deletePantrySnapshots, listPantrySnapshotsForViewer, savePantrySnapshot, updatePantrySnapshot, asSnapshotKind } from "@/lib/pantry-store";

const itemsSchema = z.array(z.string().trim().min(1)).min(1).max(100);

function photoBlobs(form: FormData) {
  return form.getAll("photos").filter((value): value is File => typeof value !== "string" && value.size > 0);
}

async function readPhotoFiles(files: File[]) {
  const photos: { bytes: Buffer; type: string }[] = [];
  for (const file of files.slice(0, 8)) {
    if (file.size > 12_000_000) {
      throw Object.assign(new Error("Each photo must be under 12MB"), { status: 400 });
    }
    photos.push({ bytes: Buffer.from(await file.arrayBuffer()), type: file.type || "image/jpeg" });
  }
  return photos;
}

export async function GET(request: Request) {
  try {
    const guest = await requireGuest();
    const kind = asSnapshotKind(new URL(request.url).searchParams.get("kind"));
    return Response.json({ snapshots: listPantrySnapshotsForViewer(kind, guest.id) });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    await requireGuest();
    const body = z.object({ ids: z.array(z.number().int().positive()).min(1).max(40) }).parse(await request.json());
    return Response.json({ deleted: deletePantrySnapshots(body.ids) });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    await requireGuest();
    const body = z.object({ id: z.number().int().positive(), items: itemsSchema }).parse(await request.json());
    return Response.json({ snapshot: updatePantrySnapshot(body.id, body.items) });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const guest = await requireGuest();
    const kind = request.headers.get("content-type") || "";
    if (kind.includes("multipart/form-data")) {
      const form = await request.formData();
      const items = itemsSchema.parse(JSON.parse(String(form.get("items") || "[]")));
      const source = String(form.get("source") || "");
      const rawKind = form.get("kind");
      const snapKind = asSnapshotKind(typeof rawKind === "string" ? rawKind : "");
      const snapshot = savePantrySnapshot(guest.id, items, source, await readPhotoFiles(photoBlobs(form)), snapKind);
      return Response.json({ snapshot });
    }
    const body = z.object({ items: itemsSchema, source: z.string().trim().max(80).optional(), kind: z.enum(["fridge", "pantry", "food", "spice", "garden"]).optional() }).parse(await request.json());
    return Response.json({ snapshot: savePantrySnapshot(guest.id, body.items, body.source || "", [], asSnapshotKind(body.kind)) });
  } catch (error) {
    return jsonError(error);
  }
}
