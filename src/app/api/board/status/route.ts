import { requireGuest } from "@/lib/auth";
import { boardPopulated } from "@/lib/board";
import { jsonError } from "@/lib/http";

export async function GET() {
  try {
    await requireGuest();
    return Response.json(boardPopulated());
  } catch (error) {
    return jsonError(error);
  }
}
