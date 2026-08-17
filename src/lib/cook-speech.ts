import type { CookBeat } from "@/lib/cook-along";

export type VoiceInfo = { name: string; lang: string; default?: boolean };

const FRACTIONS: [RegExp, string][] = [
  [/\b1\/2\b/g, "one half"],
  [/\b1\/4\b/g, "one quarter"],
  [/\b3\/4\b/g, "three quarters"],
  [/\b1\/3\b/g, "one third"],
  [/\b2\/3\b/g, "two thirds"],
  [/\b1\/8\b/g, "one eighth"],
];

function speakHms(_: string, h: string, m: string, s: string) {
  const hours = Number(h);
  const min = Number(m);
  const sec = Number(s);
  const out: string[] = [];
  if (hours) out.push(hours === 1 ? "1 hour" : `${hours} hours`);
  if (min) out.push(min === 1 ? "1 minute" : `${min} minutes`);
  if (sec) out.push(sec === 1 ? "1 second" : `${sec} seconds`);
  return out.join(" ") || "0 seconds";
}

export function forSpeech(text: string) {
  let out = (text || "").replace(/[\u201c\u201d]/g, '"').replace(/[\u2018\u2019]/g, "'").trim();
  if (!out) return "";
  for (const [from, to] of FRACTIONS) out = out.replace(from, to);
  out = out.replace(/\b(\d+):([0-5]\d):([0-5]\d)\b/g, speakHms);
  out = out.replace(/\b(\d+):([0-5]\d)\b/g, (_, m: string, s: string) => speakHms(_, "0", m, s));
  out = out.replace(/\b1 minutes\b/g, "1 minute");
  out = out.replace(/\b(\d+) minutes wait\b/g, "$1 minute wait");
  out = out.replace(/\b(\d+)\s*°?\s*F\b/g, "$1 degrees Fahrenheit");
  out = out.replace(/\b(\d+)\s*°?\s*C\b/g, "$1 degrees Celsius");
  out = out.replace(/\u00b0/g, " degrees ");
  out = out.replace(/\btbsps?\b/gi, "tablespoon");
  out = out.replace(/\btsps?\b/gi, "teaspoon");
  out = out.replace(/\bfl\.?\s*oz\b/gi, "fluid ounces");
  out = out.replace(/\boz\b/gi, "ounces");
  out = out.replace(/\blbs?\b/gi, "pounds");
  out = out.replace(/\bkg\b/gi, "kilograms");
  out = out.replace(/\b(\d+)\s*g\b/gi, "$1 grams");
  out = out.replace(/\bml\b/gi, "milliliters");
  out = out.replace(/\b(\d+)\s*l\b/gi, "$1 liters");
  out = out.replace(/\b(\d+)\s*mins?\b/gi, "$1 minutes");
  out = out.replace(/\b(\d+)\s*hrs?\b/gi, "$1 hours");
  out = out.replace(/saut[eé](?:ed|ing)?/gi, "saw-tay");
  out = out.replace(/&/g, " and ");
  out = out.replace(/[—–]/g, ", ");
  return out.replace(/\s+/g, " ").replace(/\s+([,.;!?])/g, "$1").trim();
}

function asSentence(text: string) {
  const t = text.trim();
  if (!t) return "";
  const capped = t[0].toUpperCase() + t.slice(1);
  return /[.!?]$/.test(capped) ? capped : `${capped}.`;
}

export function speakBeat(beat: CookBeat) {
  const line = forSpeech(beat.line);
  const detail = forSpeech(beat.detail);
  if (beat.kind === "wait") {
    const body = detail && detail !== line ? `${asSentence(line)} ${asSentence(detail)}` : asSentence(line);
    return `This needs a little time. ${body}`.trim();
  }
  if (detail && detail !== line) return `${asSentence(line)} ${asSentence(detail)}`;
  return asSentence(line);
}

function scoreVoice(voice: VoiceInfo) {
  const name = voice.name.toLowerCase();
  const lang = voice.lang.toLowerCase();
  if (!lang.startsWith("en")) return -100;
  let score = lang.startsWith("en-us") ? 3 : 1;
  if (/ava|samantha|allison|susan|karen|moira|aria|jenny|nicky|google us|microsoft/.test(name)) score += 8;
  if (/neural|enhanced|premium|natural/.test(name)) score += 10;
  if (/compact|novelty|bad news|good news|bells|boing|zarvox|whisper|junior|albert|fred|ralph|trinoids/.test(name)) {
    score -= 20;
  }
  if (voice.default) score += 1;
  return score;
}

export function pickVoice(voices: VoiceInfo[]) {
  const ranked = voices.filter((v) => v.lang.toLowerCase().startsWith("en")).sort((a, b) => scoreVoice(b) - scoreVoice(a));
  return ranked[0] || null;
}

let token = 0;
let currentAudio: HTMLAudioElement | null = null;

function hush() {
  if (typeof window === "undefined") return;
  currentAudio?.pause();
  currentAudio = null;
  window.speechSynthesis?.cancel();
}

export function stopCookSpeech() {
  token += 1;
  hush();
}

async function fetchAva(text: string, pace: "step" | "overview") {
  try {
    const res = await fetch("/api/cook/speak", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, pace }),
    });
    if (!res.ok) return null;
    return await res.blob();
  } catch {
    return null;
  }
}

function playBlob(blob: Blob, mine: number) {
  return new Promise<void>((resolve) => {
    if (mine !== token) {
      resolve();
      return;
    }
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    currentAudio = audio;
    const done = () => {
      URL.revokeObjectURL(url);
      if (currentAudio === audio) currentAudio = null;
      resolve();
    };
    audio.onended = done;
    audio.onerror = done;
    void audio.play().catch(done);
  });
}

function speakBrowser(spoken: string, mine: number, rate: number) {
  return new Promise<void>((resolve) => {
    if (mine !== token || typeof window === "undefined" || !window.speechSynthesis) {
      resolve();
      return;
    }
    const utter = new SpeechSynthesisUtterance(spoken);
    utter.rate = rate;
    const voice = pickVoice(window.speechSynthesis.getVoices());
    if (voice) utter.voice = voice as SpeechSynthesisVoice;
    utter.onend = () => resolve();
    utter.onerror = () => resolve();
    window.speechSynthesis.speak(utter);
  });
}

async function playLine(spoken: string, mine: number, pace: "step" | "overview") {
  const blob = await fetchAva(spoken, pace);
  if (mine !== token) return;
  if (blob) {
    await playBlob(blob, mine);
    return;
  }
  await speakBrowser(spoken, mine, pace === "overview" ? 1.08 : 0.92);
}

export function overviewLines(beats: CookBeat[]) {
  return beats.map(speakBeat).filter(Boolean);
}

export function speakCook(text: string) {
  if (typeof window === "undefined") return () => {};
  const spoken = forSpeech(text);
  if (!spoken) return () => {};
  const mine = ++token;
  hush();
  void playLine(spoken, mine, "step");
  return () => {
    if (mine === token) stopCookSpeech();
  };
}

export function speakCookAll(parts: string[], onStep?: (index: number) => void, onDone?: () => void) {
  if (typeof window === "undefined") {
    onDone?.();
    return () => {};
  }
  const lines = parts.map((row) => forSpeech(row)).filter(Boolean);
  const mine = ++token;
  hush();
  void (async () => {
    let pending = lines[0] ? fetchAva(lines[0], "overview") : Promise.resolve(null);
    for (let i = 0; i < lines.length; i += 1) {
      if (mine !== token) return;
      onStep?.(i);
      const blob = await pending;
      if (mine !== token) return;
      if (i + 1 < lines.length) pending = fetchAva(lines[i + 1], "overview");
      if (blob) await playBlob(blob, mine);
      else await speakBrowser(lines[i], mine, 1.08);
    }
    if (mine === token) onDone?.();
  })();
  return () => {
    if (mine === token) stopCookSpeech();
  };
}
