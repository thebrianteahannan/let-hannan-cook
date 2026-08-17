import { z } from "zod";
import { requireHost } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { getWeeklyBudget, setWeeklyBudget } from "@/lib/weekly-budget";

const bodySchema = z.object({
  budget: z.union([z.number(), z.string()]),
});

export async function GET() {
  try {
    await requireHost();
    return Response.json({ budget: getWeeklyBudget() });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    await requireHost();
    const body = bodySchema.parse(await request.json());
    return Response.json({ budget: setWeeklyBudget(body.budget) });
  } catch (error) {
    return jsonError(error);
  }
}
