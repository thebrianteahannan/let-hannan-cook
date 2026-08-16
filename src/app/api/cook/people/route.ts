import { z } from "zod";
import { requireHost } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { createPerson, listAdminPeople, setPersonAdmin, setPersonAllergies, setPersonEatStyle, setPersonPin, unlockPerson } from "@/lib/people";

const createSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(32),
  pin: z.string().trim().regex(/^[0-9]$/, "Code must be one digit, 0–9"),
});

const patchSchema = z.object({
  id: z.number().int().positive(),
  pin: z.string().trim().regex(/^[0-9]$/, "Code must be one digit, 0–9").optional(),
  unlock: z.boolean().optional(),
  admin: z.boolean().optional(),
  allergies: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  eatStyle: z.string().max(20).optional(),
  eatNote: z.string().max(80).optional(),
});

export async function GET() {
  try {
    await requireHost();
    return Response.json({ people: listAdminPeople() });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireHost();
    const body = createSchema.parse(await request.json());
    return Response.json(createPerson(body.name, body.pin));
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    await requireHost();
    const body = patchSchema.parse(await request.json());
    if (body.pin) return Response.json(setPersonPin(body.id, body.pin));
    if (body.unlock) return Response.json(unlockPerson(body.id));
    if (typeof body.admin === "boolean") return Response.json(setPersonAdmin(body.id, body.admin));
    if (body.allergies !== undefined) return Response.json(setPersonAllergies(body.id, body.allergies));
    if (body.eatStyle !== undefined || body.eatNote !== undefined) {
      return Response.json(setPersonEatStyle(body.id, body.eatStyle, body.eatNote));
    }
    return Response.json({ error: "Nothing to update" }, { status: 400 });
  } catch (error) {
    return jsonError(error);
  }
}
