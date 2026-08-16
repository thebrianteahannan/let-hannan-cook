import { requireGuest } from "@/lib/auth";
import { sauceBoardData } from "@/lib/sauces";
import { jsonError } from "@/lib/http";

export async function GET() {
  try {
    await requireGuest();
    return Response.json(sauceBoardData());
  } catch (error) {
    return jsonError(error);
  }
}
