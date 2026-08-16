import { offsiteMethod, splitMethod } from "@/lib/recipe-cues";

export type CookBeatKind = "gather" | "prep" | "do" | "wait";

export type CookBeat = {
  id: string;
  kind: CookBeatKind;
  line: string;
  detail: string;
  seconds: number;
  stated: boolean;
};

export const LONG_WAIT_SEC = 45 * 60;

const WORD_MIN: Record<string, number> = {
  five: 5,
  ten: 10,
  fifteen: 15,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fortyfive: 45,
  "forty-five": 45,
  sixty: 60,
};

export function prettyList(names: string[]) {
  const clean = names.map((n) => n.trim()).filter(Boolean);
  if (!clean.length) return "";
  if (clean.length === 1) return clean[0];
  if (clean.length === 2) return `${clean[0]} and ${clean[1]}`;
  return `${clean.slice(0, -1).join(", ")}, and ${clean[clean.length - 1]}`;
}

export function formatCookClock(seconds: number) {
  const n = Math.max(0, Math.round(seconds));
  const h = Math.floor(n / 3600);
  const m = Math.floor((n % 3600) / 60);
  const s = n % 60;
  if (h) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function unitToSec(n: number, unit: string) {
  const u = unit.toLowerCase();
  if (/^s/.test(u) && !/^m/.test(u) && !/^h/.test(u)) return Math.round(n);
  if (/^h/.test(u)) return Math.round(n * 3600);
  return Math.round(n * 60);
}

export function parseDuration(text: string): { seconds: number; stated: boolean } | null {
  if (/\bovernight\b/i.test(text)) return { seconds: 8 * 3600, stated: true };
  const range = text.match(/(\d+(?:\.\d+)?)\s*(?:to|-|–|—)\s*(\d+(?:\.\d+)?)\s*(seconds?|secs?|minutes?|mins?|hours?|hrs?)\b/i);
  if (range) {
    const mid = (Number(range[1]) + Number(range[2])) / 2;
    return { seconds: unitToSec(mid, range[3]), stated: true };
  }
  const one = text.match(/(\d+(?:\.\d+)?)\s*(seconds?|secs?|minutes?|mins?|hours?|hrs?)\b/i);
  if (one) return { seconds: unitToSec(Number(one[1]), one[2]), stated: true };
  const word = text.match(/\b(forty-five|fortyfive|forty five|five|ten|fifteen|twenty|thirty|forty|sixty)\s+(seconds?|minutes?|hours?)\b/i);
  if (word) {
    const key = word[1].toLowerCase().replace(/\s+/g, "");
    const n = WORD_MIN[key];
    if (n) return { seconds: unitToSec(n, word[2]), stated: true };
  }
  return null;
}

export function beatKind(text: string): CookBeatKind {
  if (/\b(marinate|brine|soak|rest|chill|refrigerate|overnight|proof|rise)\b/i.test(text)) return "wait";
  const dur = parseDuration(text);
  if (dur && /\b(bake|roast|simmer|boil|poach|braise|steep|sit|leave|let (it|them|this))\b/i.test(text)) return "wait";
  if (/\b(chop|dice|mince|slice|peel|grate|zest|cube|crush|trim|pat dry)\b/i.test(text) && !/\b(then (add|cook|fry|sear|saute|sauté)|and (add|cook|fry|sear))\b/i.test(text)) {
    return "prep";
  }
  return "do";
}

function guessSeconds(text: string, kind: CookBeatKind) {
  if (kind === "wait") {
    if (/\bmarinate|brine|soak\b/i.test(text)) return 20 * 60;
    if (/\b(rest|chill|sit)\b/i.test(text)) return 10 * 60;
    return 10 * 60;
  }
  if (/\bpreheat\b/i.test(text)) return 8 * 60;
  if (/\b(boil|cook).{0,48}\b(pasta|spaghetti|noodles|rice|lentils)\b/i.test(text)) return 10 * 60;
  if (kind === "prep") {
    if (/\b(onion|shallot|fennel)\b/i.test(text)) return 4 * 60;
    if (/\bgarlic\b/i.test(text) && !/\b(onion|tomato|pepper)\b/i.test(text)) return 90;
    return 3 * 60;
  }
  if (/\b(sear|brown|saute|sauté|fry|grill)\b/i.test(text)) return 6 * 60;
  if (/\b(simmer|bake|roast|braise|reduce)\b/i.test(text)) return 12 * 60;
  if (/\b(mix|stir|whisk|combine|toss|fold|blend)\b/i.test(text)) return 90;
  if (/\b(serve|plate|finish|taste)\b/i.test(text)) return 2 * 60;
  return 3 * 60;
}

function beatFromStep(text: string, i: number): CookBeat {
  const kind = beatKind(text);
  const dur = parseDuration(text);
  return {
    id: `step-${i}`,
    kind,
    line: text,
    detail: text,
    seconds: dur?.seconds || guessSeconds(text, kind),
    stated: Boolean(dur),
  };
}

function briefing(steps: CookBeat[]): CookBeat | null {
  const preps = steps.filter((b) => b.kind === "prep").length;
  const waits = steps.filter((b) => b.kind === "wait");
  if (!preps && !waits.length) return null;
  const bits: string[] = [];
  if (preps) bits.push(preps === 1 ? "one prep step" : `${preps} prep steps`);
  for (const wait of waits) {
    bits.push(wait.stated ? `a ${formatCookClock(wait.seconds)} wait` : "a wait (marinade or rest)");
  }
  return {
    id: "brief",
    kind: "prep",
    line: "Here's the shape of this cook.",
    detail: `You'll have ${prettyList(bits)}. Pause whenever a step is taking longer than the clock.`,
    seconds: 20,
    stated: false,
  };
}

export function cookAlongScript(
  instructions: string,
  ingredients: { name: string }[] = [],
  sourceUrl = "",
): CookBeat[] {
  if (offsiteMethod(instructions, sourceUrl).offsite) return [];
  const steps = splitMethod(instructions).map((text, i) => beatFromStep(text, i));
  if (!steps.length) return [];
  const out: CookBeat[] = [];
  const names = ingredients.map((ing) => ing.name).filter(Boolean);
  if (names.length) {
    out.push({
      id: "gather",
      kind: "gather",
      line: "Get everything on the counter.",
      detail: `You'll need ${prettyList(names)}.`,
      seconds: 90,
      stated: false,
    });
  }
  const brief = briefing(steps);
  if (brief) out.push(brief);
  out.push(...steps);
  out.push({
    id: "finish",
    kind: "do",
    line: "That's the method.",
    detail: "Taste it. Serve it. Pause if you still have plating to do.",
    seconds: 90,
    stated: false,
  });
  return out;
}

export function cookAlongTotal(beats: CookBeat[]) {
  return beats.reduce((sum, beat) => sum + beat.seconds, 0);
}
