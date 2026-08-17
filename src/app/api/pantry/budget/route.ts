import { z } from "zod";
import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { swapInterested } from "@/lib/interested";
import { weekBudgetStatus } from "@/lib/weekly-budget";

const swapSchema = z.object({
  fromId: z.number().int().positive(),
  fromSnapshotId: z.number().int().positive().nullable().optional(),
  toId: z.number().int().positive(),
});

function needAdmin(isAdmin: boolean) {
  if (isAdmin) return;
  const err = new Error("Only a house admin can switch a Menu recipe");
  (err as Error & { status: number }).status = 403;
  throw err;
}

export async function GET() {
  try {
    const guest = await requireGuest();
    return Response.json({ ...weekBudgetStatus(guest.id), canMark: guest.isHost });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const guest = await requireGuest();
    needAdmin(guest.isHost);
    const body = swapSchema.parse(await request.json());
    const recipe = swapInterested(guest.id, body.fromId, body.fromSnapshotId ?? null, body.toId);
    return Response.json({ recipe, ...weekBudgetStatus(guest.id), canMark: true });
  } catch (error) {
    return jsonError(error);
  }
}
