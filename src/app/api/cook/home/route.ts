import { z } from "zod";
import { requireHost } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { addHomeSupply, listHomeSupplies, removeHomeSupply, updateHomeSupply } from "@/lib/home-supplies";

const addSchema = z.object({
  name: z.string().trim().min(1).max(48),
  everyMonths: z.number().int().min(1).max(36).optional(),
});

const patchSchema = z.object({
  id: z.number().int().positive(),
  needed: z.boolean().optional(),
  note: z.string().max(80).optional(),
  lastChanged: z.string().trim().max(10).nullable().optional(),
  everyMonths: z.number().int().min(0).max(36).nullable().optional(),
  name: z.string().trim().min(1).max(48).optional(),
  gotIt: z.boolean().optional(),
});

export async function GET() {
  try {
    await requireHost();
    return Response.json({ items: listHomeSupplies() });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireHost();
    const body = addSchema.parse(await request.json());
    return Response.json(addHomeSupply(body.name, body.everyMonths));
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    await requireHost();
    const body = patchSchema.parse(await request.json());
    return Response.json(updateHomeSupply(body.id, body));
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    await requireHost();
    const body = z.object({ id: z.number().int().positive() }).parse(await request.json());
    return Response.json(removeHomeSupply(body.id));
  } catch (error) {
    return jsonError(error);
  }
}
