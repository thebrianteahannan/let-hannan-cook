import { requireGuest } from "@/lib/auth";
import { dessertBoardData } from "@/lib/desserts";
import { jsonError } from "@/lib/http";

export async function GET() {
  try {
    await requireGuest();
    return Response.json(dessertBoardData());
  } catch (error) {
    return jsonError(error);
  }
}
