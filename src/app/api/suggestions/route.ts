import { z } from "zod";
import { isHost, requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { asSuggestKind } from "@/lib/house-suggest";
import { addHouseSuggestion, listHouseSuggestions } from "@/lib/house-suggest-store";

const bodySchema = z.object({
  kind: z.string(),
  name: z.string().max(120),
});

function needPhotoAdmin(ok: boolean) {
  if (ok) return;
  const err = new Error("Only a house admin can upload a recipe suggestion");
  (err as Error & { status: number }).status = 403;
  throw err;
}

export async function GET(request: Request) {
  try {
    const guest = await requireGuest();
    const kind = asSuggestKind(new URL(request.url).searchParams.get("kind") || "");
    return Response.json({
      suggestions: listHouseSuggestions(kind),
      meId: guest.id,
      canReview: guest.isHost || (await isHost()),
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const guest = await requireGuest();
    const kind = request.headers.get("content-type") || "";
    if (kind.includes("multipart/form-data")) {
      needPhotoAdmin(guest.isHost);
      const form = await request.formData();
      const file = form.get("photo");
      if (typeof file === "string" || !file || !file.size) {
        const err = new Error("Add a photo");
        (err as Error & { status: number }).status = 400;
        throw err;
      }
      if (file.size > 12_000_000) {
        const err = new Error("Each photo must be under 12MB");
        (err as Error & { status: number }).status = 400;
        throw err;
      }
      const image = { bytes: Buffer.from(await file.arrayBuffer()), type: file.type || "image/jpeg" };
      return Response.json({
        suggestions: addHouseSuggestion(guest.id, String(form.get("kind") || "recipe"), String(form.get("name") || ""), image),
      });
    }
    const body = bodySchema.parse(await request.json());
    return Response.json({ suggestions: addHouseSuggestion(guest.id, body.kind, body.name) });
  } catch (error) {
    return jsonError(error);
  }
}
