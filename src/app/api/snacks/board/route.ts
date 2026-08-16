import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { snackBoardData } from "@/lib/snacks";

export async function GET() {
  try {
    await requireGuest();
    return Response.json(snackBoardData());
  } catch (error) {
    return jsonError(error);
  }
}
