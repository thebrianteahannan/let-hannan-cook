import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { dedupeItems } from "@/lib/pantry";
import { identifyPantryItems, pantryItemCap } from "@/lib/vision";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

async function readImages(files: File[]) {
  const images: string[] = [];
  for (const file of files) {
    if (file.size > 12_000_000) {
      throw Object.assign(new Error("Each photo must be under 12MB"), { status: 400 });
    }
    const buf = Buffer.from(await file.arrayBuffer());
    images.push(buf.toString("base64"));
  }
  return images;
}

export async function POST(request: Request) {
  try {
    await requireGuest();
    const form = await request.formData();
    const photos = form.getAll("photos").filter((v): v is File => v instanceof File && v.size > 0);
    const tiles = form.getAll("tiles").filter((v): v is File => v instanceof File && v.size > 0);
    if (!photos.length && !tiles.length) {
      return Response.json({ error: "Add at least one photo" }, { status: 400 });
    }
    if (photos.length + tiles.length > 24) {
      return Response.json({ error: "Too many photos at a time" }, { status: 400 });
    }
    const rawKind = String(form.get("kind") || "");
    const kind = rawKind === "spices" || rawKind === "garden" ? rawKind : "";
    const photoBytes = await readImages(photos);
    const tileBytes = kind === "garden" ? [] : await readImages(tiles);
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const send = (payload: Record<string, unknown>) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        };
        try {
          const cap = pantryItemCap(kind);
          const result = await identifyPantryItems(photoBytes, tileBytes, (items, provider) => {
            send({ type: "items", items: dedupeItems(items).slice(0, cap), provider });
          }, kind);
          send({ type: "done", items: dedupeItems(result.items).slice(0, cap), provider: result.provider });
        } catch (error) {
          const message = error instanceof Error ? error.message : "Could not identify items";
          send({ type: "error", error: message });
        } finally {
          controller.close();
        }
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}
