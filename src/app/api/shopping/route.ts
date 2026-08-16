import { z } from "zod";
import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { addShoppingExtra, getShopping, removeShoppingExtra, setShoppingChecked } from "@/lib/shopping";

function needAdmin(isAdmin: boolean) {
  if (isAdmin) return;
  const err = new Error("Only a house admin can change the shopping list");
  (err as Error & { status: number }).status = 403;
  throw err;
}

export async function GET() {
  try {
    const guest = await requireGuest();
    return Response.json({ ...getShopping(), canAdd: guest.isHost });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const guest = await requireGuest();
    needAdmin(guest.isHost);
    const body = z.object({ name: z.string().trim().min(1).max(48) }).parse(await request.json());
    return Response.json({ ...addShoppingExtra(body.name, guest.id), canAdd: true });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    await requireGuest();
    const body = z.object({ name: z.string().trim().min(1), checked: z.boolean() }).parse(await request.json());
    return Response.json(setShoppingChecked(body.name, body.checked));
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const guest = await requireGuest();
    needAdmin(guest.isHost);
    const body = z.object({ name: z.string().trim().min(1) }).parse(await request.json());
    return Response.json({ ...removeShoppingExtra(body.name), canAdd: true });
  } catch (error) {
    return jsonError(error);
  }
}
