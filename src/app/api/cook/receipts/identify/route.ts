import { requireHost } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { identifyReceipt } from "@/lib/receipt-vision";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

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
    await requireHost();
    const form = await request.formData();
    const photos = form.getAll("photos").filter((value): value is File => typeof value !== "string" && value.size > 0);
    const text = String(form.get("text") || "");
    if (!photos.length && !text.trim()) return Response.json({ error: "Add a photo or paste an order" }, { status: 400 });
    const result = await identifyReceipt(photos.length ? await readImages(photos) : [], text);
    return Response.json(result);
  } catch (error) {
    return jsonError(error);
  }
}
