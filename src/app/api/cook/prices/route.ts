import { z } from "zod";
import { requireHost } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { listPriceFlags } from "@/lib/price-flags";
import { clearOverride, setOverride } from "@/lib/price-overrides";

const saveSchema = z.object({
  name: z.string().trim().min(1).max(64),
  price: z.number().positive().max(200),
});

const clearSchema = z.object({
  name: z.string().trim().min(1).max(64),
});

export async function GET() {
  try {
    await requireHost();
    return Response.json(listPriceFlags());
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireHost();
    const body = saveSchema.parse(await request.json());
    setOverride(body.name, body.price);
    return Response.json(listPriceFlags());
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    await requireHost();
    const body = clearSchema.parse(await request.json());
    clearOverride(body.name);
    return Response.json(listPriceFlags());
  } catch (error) {
    return jsonError(error);
  }
}
