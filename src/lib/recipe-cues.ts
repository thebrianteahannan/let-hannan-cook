const RULES: { test: RegExp; weight: number }[] = [
  { test: /\b(do not|don't|never|don't skip)\b/i, weight: 6 },
  { test: /\b(watch(?:ing)? carefully|careful(?:ly)? not|does not scorch|not to burn)\b/i, weight: 6 },
  { test: /\b(exactly|must|important|key is|tip:|don't let|do not let)\b/i, weight: 5 },
  { test: /\b(no more than|no longer than|at least)\b.{0,24}\b(seconds?|minutes?|hours?)\b/i, weight: 5 },
  { test: /\b(in batches|pat dry|off the heat|from the heat|ice(?:d)? water)\b/i, weight: 5 },
  { test: /\b(overnight|sit at room temperature|come to room temperature|rest(?: it| the| for)|chill(?:ing)? (?:for|until|overnight|completely)|(?:in the refrigerator|refrigerate) (?:for|until|while|before|overnight))\b/i, weight: 4 },
  { test: /\b(that is what|this is what|the reason you|don't skip this)\b/i, weight: 4 },
  { test: /\b(not the|rather than|without losing volume|don't overmix)\b/i, weight: 4 },
  { test: /\d+\s*°?\s*(?:f|c|fahrenheit|celsius|degrees)\b/i, weight: 3 },
  { test: /\buntil (?:golden|tender|thick|reduced|al dente|soft peaks|stiff|no longer|translucent)\b/i, weight: 3 },
];

function tidy(s: string) {
  return s.replace(/^\d+[.)]\s*/, "").replace(/\s+/g, " ").trim();
}

function sentences(text: string) {
  return text
    .replace(/\r\n/g, "\n")
    .split(/\n+/)
    .flatMap((para) => para.split(/(?<=[.!?])\s+(?=[A-Z0-9“"])/))
    .map(tidy)
    .filter((s) => s.length > 22 && !/^https?:/i.test(s) && !/^full method on the source/i.test(s));
}

function isAside(s: string) {
  const n = s.toLowerCase();
  if (/\b(i |i'm |i've |i’d |my husband|this blog|you can find)\b/.test(n)) return true;
  if (/\b(leftovers?|keeps well|grocery store|refrigerated section)\b/.test(n)) return true;
  if (/\b(for up to \d+|freeze it for up to|never be able)\b/.test(n)) return true;
  return false;
}

function score(sentence: string) {
  if (isAside(sentence)) return 0;
  return RULES.reduce((sum, rule) => (rule.test.test(sentence) ? sum + rule.weight : sum), 0);
}

function punch(sentence: string) {
  if (sentence.length <= 130) return sentence.replace(/[.]+$/, "");
  const hit = RULES.map((rule) => sentence.match(rule.test)).find(Boolean);
  const at = hit?.index ?? 0;
  const startCut = Math.max(sentence.lastIndexOf("; ", at), sentence.lastIndexOf(". ", at), sentence.lastIndexOf(": ", at));
  const start = startCut >= 0 && at - startCut < 80 ? startCut + 2 : Math.max(0, sentence.lastIndexOf(" ", Math.max(0, at - 28)) + 1);
  let end = sentence.indexOf(". ", at);
  if (end < 0) end = sentence.indexOf("; ", at);
  if (end < 0) end = Math.min(sentence.length, start + 120);
  if (end - start > 120) {
    const cut = sentence.lastIndexOf(" ", start + 120);
    if (cut > start) end = cut;
  }
  return tidy(sentence.slice(start, end)).replace(/[.]+$/, "");
}

function alike(a: string, b: string) {
  const na = a.toLowerCase();
  const nb = b.toLowerCase();
  if (na.includes(nb) || nb.includes(na)) return true;
  if (/\bice(?:d)? water\b/.test(na) && /\bice(?:d)? water\b/.test(nb)) return true;
  const wa = new Set(na.split(/[^a-z0-9]+/).filter((w) => w.length > 3));
  const shared = nb.split(/[^a-z0-9]+/).filter((w) => w.length > 3 && wa.has(w)).length;
  return shared >= 5;
}

function badStart(s: string) {
  if (/^[A-Z“"']/.test(s)) return false;
  return !/^(if|until|then|when|after|before|once|for|while|with|without|don't|do not)\b/i.test(s);
}

export function recipeCues(instructions: string, limit = 5) {
  const ranked = sentences(instructions)
    .map((text) => ({ text: punch(text), n: score(text) }))
    .filter((row) => row.n >= 4 && row.text.length > 18 && !isAside(row.text) && !badStart(row.text))
    .sort((a, b) => b.n - a.n || a.text.length - b.text.length);
  const out: string[] = [];
  for (const row of ranked) {
    if (out.some((have) => alike(have, row.text))) continue;
    out.push(row.text);
    if (out.length >= limit) break;
  }
  return out;
}

export function offsiteMethod(instructions: string, sourceUrl = "") {
  const text = instructions.trim();
  const fromText = text.match(/https?:\/\/\S+/)?.[0] || "";
  const url = (sourceUrl || fromText).trim();
  const placeholder = /full method on the source page/i.test(text) || /^follow the ingredient list and cook through\.?$/i.test(text);
  return { offsite: placeholder, url };
}

export function splitMethod(instructions: string) {
  const blocks = instructions
    .replace(/\r\n/g, "\n")
    .split(/\n+/)
    .map((s) => s.trim())
    .filter((s) => s && !/^https?:/i.test(s));
  const out: string[] = [];
  for (const block of blocks) {
    const clean = tidy(block);
    const bits = clean.split(/(?<=[.!?])\s+(?=[A-Z])/).map(tidy).filter(Boolean);
    if (bits.length > 1) out.push(...bits);
    else if (clean) out.push(clean);
  }
  return out;
}

export function cueParts(step: string, cues: string[]) {
  const ranges: [number, number][] = [];
  const lower = step.toLowerCase();
  for (const cue of cues) {
    const needle = cue.toLowerCase();
    let from = 0;
    while (from < lower.length) {
      const i = lower.indexOf(needle, from);
      if (i < 0) break;
      ranges.push([i, i + cue.length]);
      from = i + cue.length;
    }
  }
  ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const merged: [number, number][] = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else merged.push([...range]);
  }
  if (!merged.length) return [{ text: step, hit: false }];
  const parts: { text: string; hit: boolean }[] = [];
  let at = 0;
  for (const [start, end] of merged) {
    if (start > at) parts.push({ text: step.slice(at, start), hit: false });
    parts.push({ text: step.slice(start, end), hit: true });
    at = end;
  }
  if (at < step.length) parts.push({ text: step.slice(at), hit: false });
  return parts.filter((part) => part.text);
}
