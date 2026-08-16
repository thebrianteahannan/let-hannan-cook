import { requireGuest } from "@/lib/auth";
import { categoryBoardData } from "@/lib/categories";
import { jsonError } from "@/lib/http";

export async function GET() {
  try {
    await requireGuest();
    return Response.json(categoryBoardData());
  } catch (error) {
    return jsonError(error);
  }
}
