import { requireHost } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { generateWeek } from "@/lib/week";

export async function POST() {
  try {
    await requireHost();
    const result = generateWeek();
    if ("ok" in result && result.ok === false) {
      return Response.json(result, { status: 400 });
    }
    return Response.json(result);
  } catch (error) {
    return jsonError(error);
  }
}
