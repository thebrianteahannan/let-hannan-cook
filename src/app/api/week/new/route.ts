import { requireHost } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { newWeek } from "@/lib/week";

export async function POST() {
  try {
    await requireHost();
    return Response.json(newWeek());
  } catch (error) {
    return jsonError(error);
  }
}
