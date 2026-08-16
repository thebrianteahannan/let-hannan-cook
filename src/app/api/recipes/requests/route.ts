import { z } from "zod";
import { isHost, requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { addRecipeRequest, closeRecipeRequest, listRecipeRequests } from "@/lib/recipe-request-store";

const nameSchema = z.object({
  title: z.string().max(120),
});

const closeSchema = z.object({
  id: z.number().int().positive(),
});

function needPhotoAdmin(ok: boolean) {
  if (ok) return;
  const err = new Error("Only a house admin can upload a recipe suggestion");
  (err as Error & { status: number }).status = 403;
  throw err;
}

async function canCloseAny(isAdmin: boolean) {
  return isAdmin || (await isHost());
}

export async function GET() {
  try {
    const guest = await requireGuest();
    return Response.json({
      requests: listRecipeRequests(),
      meId: guest.id,
      canClose: guest.isHost || (await isHost()),
      canSuggestPhoto: guest.isHost,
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
      const title = String(form.get("title") || "");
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
      return Response.json({ requests: addRecipeRequest(guest.id, title, image) });
    }
    const body = nameSchema.parse(await request.json());
    return Response.json({ requests: addRecipeRequest(guest.id, body.title) });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const guest = await requireGuest();
    const body = closeSchema.parse(await request.json());
    return Response.json({ requests: closeRecipeRequest(body.id, guest.id, await canCloseAny(guest.isHost)) });
  } catch (error) {
    return jsonError(error);
  }
}
