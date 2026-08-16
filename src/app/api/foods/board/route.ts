import { requireGuest } from "@/lib/auth";
import { foodBoardData } from "@/lib/foods";
import { jsonError } from "@/lib/http";

export async function GET() {
  try {
    await requireGuest();
    return Response.json(foodBoardData());
  } catch (error) {
    return jsonError(error);
  }
}
