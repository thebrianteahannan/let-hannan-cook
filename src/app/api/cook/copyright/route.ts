import { z } from "zod";
import { requireHost } from "@/lib/auth";
import { setRecipeActive } from "@/lib/catalog";
import { reviewCopyright } from "@/lib/copyright-review";
import { jsonError } from "@/lib/http";

export async function GET() {
  try {
    await requireHost();
    return Response.json(reviewCopyright());
  } catch (error) {
    return jsonError(error);
  }
}

const bodySchema = z.object({
  ids: z.array(z.number().int().positive()).min(1).max(400),
  active: z.boolean(),
});

export async function PATCH(request: Request) {
  try {
    await requireHost();
    const body = bodySchema.parse(await request.json());
    for (const id of body.ids) setRecipeActive(id, body.active);
    return Response.json(reviewCopyright());
  } catch (error) {
    return jsonError(error);
  }
}
