import { z } from "zod";
import { requireHost } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { checkMealPhoto, type AgeBand } from "@/lib/meal-check";
import { listAdminPeople } from "@/lib/people";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const ageSchema = z.enum(["child", "teen", "adult"]);

export async function POST(request: Request) {
  try {
    await requireHost();
    const form = await request.formData();
    const photo = form.get("photo");
    if (!(photo instanceof File) || !photo.size) return Response.json({ error: "Add a photo of the plate" }, { status: 400 });
    if (photo.size > 12_000_000) return Response.json({ error: "Photo must be under 12MB" }, { status: 400 });
    const guestId = Number(form.get("guestId") || 0);
    const ageBand = ageSchema.parse(String(form.get("ageBand") || "adult")) as AgeBand;
    const person = listAdminPeople().find((row) => row.id === guestId);
    if (!person) return Response.json({ error: "Pick someone in the house" }, { status: 400 });
    const image = Buffer.from(await photo.arrayBuffer()).toString("base64");
    return Response.json(
      await checkMealPhoto(image, { name: person.displayName, allergies: person.allergies || [], eatStyle: person.eatStyle }, ageBand),
    );
  } catch (error) {
    return jsonError(error);
  }
}
