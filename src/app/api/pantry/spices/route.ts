import { z } from "zod";
import { requireGuest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { addSpices, listSpiceRack, removeSpice, spiceCatalog } from "@/lib/spice-rack";

const addSchema = z.object({
  items: z.array(z.string().trim().min(1)).max(100).optional(),
  name: z.string().trim().min(1).optional(),
});

const removeSchema = z.object({
  name: z.string().trim().min(1),
});

export async function GET() {
  try {
    await requireGuest();
    return Response.json({ items: listSpiceRack(), catalog: spiceCatalog() });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const guest = await requireGuest();
    const body = addSchema.parse(await request.json());
    const incoming = [...(body.items || []), ...(body.name ? [body.name] : [])];
    if (!incoming.length) {
      return Response.json({ error: "Add a spice" }, { status: 400 });
    }
    return Response.json({ items: addSpices(incoming, guest.id), catalog: spiceCatalog() });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const guest = await requireGuest();
    const body = removeSchema.parse(await request.json());
    return Response.json({ items: removeSpice(body.name, guest.id), catalog: spiceCatalog() });
  } catch (error) {
    return jsonError(error);
  }
}
