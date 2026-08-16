import { getGuest, isHost } from "@/lib/auth";
import { jsonError } from "@/lib/http";

export async function GET() {
  try {
    return Response.json({ guest: await getGuest(), isHost: await isHost() });
  } catch (error) {
    return jsonError(error);
  }
}
