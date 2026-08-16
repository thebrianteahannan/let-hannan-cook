import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { weekPayload } from "@/lib/week";

export async function GET() {
  try {
    await requireGuest();
    return Response.json(weekPayload());
  } catch (error) {
    return jsonError(error);
  }
}
