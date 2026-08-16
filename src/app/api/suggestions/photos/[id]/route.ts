import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { readSuggestionPhoto } from "@/lib/house-suggest-store";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireGuest();
    const id = Number((await params).id);
    const photo = Number.isInteger(id) ? readSuggestionPhoto(id) : null;
    if (!photo) return new Response("Not found", { status: 404 });
    return new Response(new Uint8Array(photo.bytes), {
      headers: { "Content-Type": photo.mime, "Cache-Control": "private, max-age=86400" },
    });
  } catch (error) {
    return jsonError(error);
  }
}
