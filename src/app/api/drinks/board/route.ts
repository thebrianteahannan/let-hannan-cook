import { requireGuest } from "@/lib/auth";
import { drinkBoardData } from "@/lib/drinks";
import { jsonError } from "@/lib/http";

export async function GET() {
  try {
    await requireGuest();
    return Response.json(drinkBoardData());
  } catch (error) {
    return jsonError(error);
  }
}
