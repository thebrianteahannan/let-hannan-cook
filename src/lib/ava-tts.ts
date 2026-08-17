import { createHash } from "crypto";
import fs from "fs";
import path from "path";
import { EdgeTTS } from "edge-tts-universal";

export const AVA_VOICE = "en-US-AvaNeural";
export type AvaPace = "step" | "overview";

function fail(message: string, status: number) {
  const err = new Error(message);
  (err as Error & { status: number }).status = status;
  return err;
}

export function avaRate(pace: AvaPace) {
  return pace === "overview" ? "+12%" : "+8%";
}

export function avaCacheKey(text: string, rate: string) {
  return createHash("sha1").update(`${AVA_VOICE}|${rate}|${text}`).digest("hex");
}

function cacheDir() {
  return process.env.TTS_CACHE_DIR || path.join(process.cwd(), "data", "runtime", "tts");
}

export async function synthesizeAva(text: string, pace: AvaPace = "step") {
  const spoken = text.trim().slice(0, 1500);
  if (!spoken) throw fail("Nothing to say", 400);
  const rate = avaRate(pace);
  const file = path.join(cacheDir(), `${avaCacheKey(spoken, rate)}.mp3`);
  if (fs.existsSync(file)) {
    const hit = fs.readFileSync(file);
    if (hit.length) return hit;
  }
  const tts = new EdgeTTS(spoken, AVA_VOICE, { rate });
  const result = await tts.synthesize();
  const buf = Buffer.from(await result.audio.arrayBuffer());
  if (!buf.length) throw fail("Could not make speech", 502);
  fs.mkdirSync(cacheDir(), { recursive: true });
  fs.writeFileSync(file, buf);
  return buf;
}
