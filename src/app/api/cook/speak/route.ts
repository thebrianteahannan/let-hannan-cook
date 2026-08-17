import { z } from "zod";
import { requireGuest } from "@/lib/auth";
import { synthesizeAva } from "@/lib/ava-tts";
import { jsonError } from "@/lib/http";

const bodySchema = z.object({
  text: z.string().max(1500),
  pace: z.enum(["step", "overview"]).optional(),
});

export async function POST(request: Request) {
  try {
    await requireGuest();
    const body = bodySchema.parse(await request.json());
    const bytes = await synthesizeAva(body.text, body.pace || "step");
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "private, max-age=86400",
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}
