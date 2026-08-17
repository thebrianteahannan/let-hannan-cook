const SCAN = `Inventory the foods in this photo of a home pantry, cupboard, or refrigerator.
Scan every shelf, door bin, and drawer from left to right.
Read labels when they are readable. Name the food, not the brand.
Include produce, dairy, condiments, cans, boxes, jars, and bottles.
Do not invent items. Do not add typical staples unless they are visible.
Check for bread, tortillas, oil, milk, stuffing, popcorn, pancake mix, jam, and fruit — only if you can see them.
Skip empty bags, shelves, clips, and non-food objects. Skip opaque leftovers.
Never write generic words like canned food or sauces.
Reply with one grocery name per line only. No intro, no reasoning.`;

const LABELS = `Read every visible food label in this photo.
List each distinct packaged food as a short grocery name.
Skip brands and non-food text. One name per line. Do not invent items.`;

const SPICE_SCAN = `Inventory the spice jars and seasonings in this photo of a spice rack or spice cabinet.
Read labels when they are readable. Name the spice, not the brand.
Include dried herbs, ground spices, blends, salt, pepper, chili flakes, and seasoning mixes.
Do not invent items. Skip empty jars, shelves, and non-food objects.
Reply with one spice name per line only. No intro, no reasoning.`;

const SPICE_LABELS = `Read every visible spice or seasoning label in this photo.
List each distinct spice as a short grocery name.
Skip brands and non-food text. One name per line. Do not invent items.`;

const GARDEN_SCAN = `List only the edible plants you can clearly see in this home garden photo.
A typical photo has a few plants, not a produce catalog. Name each plant once. Stop when you have named what is visible.
Do not invent plants. Do not list vegetables that might be there. Skip grass, weeds, pots, soil, mulch, tools, fences, and non-edible flowers.
One plant name per line only. No intro, no reasoning. At most 8 names.`;

const GARDEN_LABELS = `Read only plant markers you can actually see in this garden photo.
List each distinct edible plant once. Do not invent a produce list. One name per line. At most 8 names.`;

function promptsFor(kind?: string) {
  if (kind === "spices") return { scan: SPICE_SCAN, labels: SPICE_LABELS };
  if (kind === "garden") return { scan: GARDEN_SCAN, labels: GARDEN_LABELS };
  return { scan: SCAN, labels: LABELS };
}

function hostCandidates() {
  const env = (process.env.OLLAMA_HOST || "").trim().replace(/\/$/, "");
  return [...new Set([env, "http://127.0.0.1:11434", "http://host.docker.internal:11434"].filter(Boolean))];
}

let resolvedHost = "";
let lastOllamaError = "";

async function ollamaHost() {
  if (resolvedHost) return resolvedHost;
  for (const host of hostCandidates()) {
    try {
      const res = await fetch(`${host}/api/tags`, { signal: AbortSignal.timeout(2500) });
      if (res.ok) {
        resolvedHost = host;
        lastOllamaError = "";
        return host;
      }
    } catch {
      /* try the next address */
    }
  }
  lastOllamaError =
    "Can't reach Ollama from Docker. Ollama is on this Mac; the kitchen app has to use host.docker.internal, not localhost inside the container.";
  return hostCandidates()[0];
}

function cleanName(v: string) {
  return v
    .trim()
    .toLowerCase()
    .replace(/^[-*•\d.)\s]+/, "")
    .replace(/["']/g, "")
    .replace(/\s+\d+(\.\d+)?(\s+\d+(\.\d+)?)*$/g, "")
    .replace(/\s+\(.*\)$/, "")
    .trim();
}

function asNames(raw: unknown, kind?: string): string[] {
  if (Array.isArray(raw)) {
    return cutHallucination(raw.map((v) => cleanName(String(v))).filter((v) => keepItem(v, kind)), kind);
  }
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    const nested = obj.items || obj.ingredients || obj.foods || Object.values(obj).find(Array.isArray);
    if (nested) return asNames(nested, kind);
  }
  return [];
}

function keepItem(v: string, kind?: string) {
  if (v.length < 2 || v.length > 48) return false;
  if (/^(i |here |the photo|looking|json|array|items|sure|this |shelf|clip|bag|container|plastic|wire|door|drawer|wait|maybe|let |first|top |bottom |so |need |check|assume|end$)/.test(v)) {
    return false;
  }
  if (kind === "garden" && /^(weed|weeds|grass|soil|mulch|pot|pots|planter|fence|flower|flowers|leaf|leaves|plant|plants|dirt|rock|rocks|hose|garden|yard)$/.test(v)) {
    return false;
  }
  return !/^(shelf|clip|bag|container|plastic|wire|refrigerator|fridge|pantry|sauces?|food|leftovers?|produce|condiments|snacks|groceries)$/.test(v);
}

export function pantryItemCap(kind?: string) {
  return kind === "garden" ? 8 : 100;
}

export function cutHallucination(items: string[], kind?: string) {
  const out: string[] = [];
  const prefixCount = new Map<string, number>();
  const cap = pantryItemCap(kind);
  for (const item of items) {
    if (item === "canned food" || item === "canned goods") continue;
    const prefix = item.startsWith("canned ") ? "canned" : item.split(/\s+/).slice(0, 2).join(" ");
    const n = (prefixCount.get(prefix) || 0) + 1;
    prefixCount.set(prefix, n);
    if (n >= 3) break;
    out.push(item);
    if (out.length >= cap) break;
  }
  return out;
}

export function parseItemList(text: string, kind?: string) {
  const trimmed = text.trim().replace(/^```(?:json)?\s*|\s*```$/g, "");
  const brace = trimmed.indexOf("{");
  const bracket = trimmed.indexOf("[");
  const start = brace === -1 ? bracket : bracket === -1 ? brace : Math.min(brace, bracket);
  if (start !== -1) {
    try {
      const names = asNames(JSON.parse(trimmed.slice(start)), kind);
      if (names.length) return names;
    } catch {
      const end = trimmed.lastIndexOf("]");
      if (end > start) {
        try {
          const names = asNames(JSON.parse(trimmed.slice(trimmed.indexOf("["), end + 1)), kind);
          if (names.length) return names;
        } catch {
          /* line parse */
        }
      }
    }
  }
  return cutHallucination(trimmed.split(/[\n,;]+/).map(cleanName).filter((v) => keepItem(v, kind)), kind);
}

async function ollamaTags() {
  const host = await ollamaHost();
  try {
    const res = await fetch(`${host}/api/tags`, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) {
      lastOllamaError = `Ollama at ${host} returned ${res.status}.`;
      return [];
    }
    const data = (await res.json()) as { models?: { name: string }[] };
    lastOllamaError = "";
    return (data.models || []).map((m) => m.name);
  } catch {
    lastOllamaError =
      lastOllamaError || `Can't reach Ollama at ${host}. If the app is in Docker, use http://host.docker.internal:11434.`;
    return [];
  }
}

async function ollamaChat(model: string, content: string, images?: string[], asJson = false) {
  const res = await fetch(`${await ollamaHost()}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      stream: false,
      ...(asJson ? { format: "json" } : {}),
      options: { temperature: 0.1, num_predict: 240, stop: ["\nCanned food", "\nCanned Tomato"] },
      think: false,
      messages: [{ role: "user", content, images }],
    }),
  });
  if (!res.ok) return "";
  const data = (await res.json()) as { message?: { content?: string; thinking?: string } };
  const text = `${data.message?.content || ""}\n${data.message?.thinking || ""}`;
  return text.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
}

function pickModel(names: string[], preferred: string[]) {
  for (const want of preferred) {
    const hit = names.find((n) => n === want || n.startsWith(`${want}:`));
    if (hit) return hit;
  }
  return null;
}

async function ollamaVisionModel() {
  const names = await ollamaTags();
  return pickModel(names, [
    "qwen3-vl:8b-instruct",
    "qwen3-vl:4b-instruct",
    "qwen2.5vl:7b",
    "qwen2.5vl:3b",
    "qwen2.5vl",
    "llama3.2-vision",
    "llava",
    "minicpm-v",
    "qwen3-vl:8b",
    "qwen3-vl",
    "moondream",
  ]);
}

async function tidyWithTextModel(notes: string[]) {
  const prose = notes.filter(Boolean).join("\n\n");
  if (!prose.trim()) return [];
  const names = await ollamaTags();
  const textModel = pickModel(
    names.filter((n) => !/vl|vision|llava|moondream|bakllava/.test(n)),
    ["llama3.2", "llama3", "qwen"],
  );
  if (!textModel) return parseItemList(prose);
  const reply = await ollamaChat(
    textModel,
    `Turn these pantry photo notes into a JSON object {"items":["name"]}.
Keep only foods the notes say are actually visible. Drop guesses (maybe, wait, assume).
Drop brands, shelves, and repeated generic canned goods. No duplicates.\n\n${prose.slice(0, 6000)}`,
    undefined,
    true,
  );
  const parsed = parseItemList(reply);
  return parsed.length ? parsed : parseItemList(prose);
}

async function scanImage(model: string, image: string, prompt: string, onPartial?: (items: string[]) => void, kind?: string) {
  const predict = kind === "garden" ? 64 : 240;
  if (!onPartial) {
    const reply = await ollamaChat(model, prompt, [image], false);
    return { reply, items: parseItemList(reply, kind) };
  }
  const res = await fetch(`${await ollamaHost()}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      stream: true,
      options: { temperature: 0.1, num_predict: predict, stop: ["\nCanned food", "\nCanned Tomato"] },
      think: false,
      messages: [{ role: "user", content: prompt, images: [image] }],
    }),
  });
  if (!res.ok || !res.body) return { reply: "", items: [] };
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  let reply = "";
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    buf += decoder.decode(chunk.value, { stream: true });
    const rows = buf.split("\n");
    buf = rows.pop() || "";
    for (const row of rows) {
      if (!row.trim()) continue;
      try {
        const ev = JSON.parse(row) as { message?: { content?: string } };
        reply += ev.message?.content || "";
        const cut = reply.lastIndexOf("\n");
        const items = cut === -1 ? [] : parseItemList(reply.slice(0, cut), kind);
        if (items.length) onPartial(items);
      } catch {
        /* skip a broken stream row */
      }
    }
  }
  reply = reply.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
  return { reply, items: parseItemList(reply, kind) };
}

type OnItems = (items: string[], provider: string) => void;

async function identifyWithOllama(images: string[], tiles: string[], onItems?: OnItems, kind?: string) {
  const model = await ollamaVisionModel();
  if (!model) return null;
  const provider = `Ollama ${model}`;
  const prompts = promptsFor(kind);
  const notes: string[] = [];
  const found: string[] = [];
  const emit = () => onItems?.(found, provider);
  const queue = kind === "garden" ? [...images] : [...images, ...tiles];
  for (const image of queue) {
    const before = found.length;
    const take = (partial: string[]) => {
      found.length = before;
      found.push(...partial);
      if (found.length > pantryItemCap(kind)) found.length = pantryItemCap(kind);
      emit();
    };
    const scan = await scanImage(model, image, prompts.scan, take, kind);
    notes.push(scan.reply);
    take(scan.items);
    if (!scan.items.length) {
      const labels = await scanImage(model, image, prompts.labels, take, kind);
      notes.push(labels.reply);
      take(labels.items);
    }
  }
  if (kind !== "garden" && found.length < 6) {
    const tidied = await tidyWithTextModel(notes);
    if (tidied.length) {
      found.push(...tidied);
      emit();
    }
  }
  if (found.length > pantryItemCap(kind)) found.length = pantryItemCap(kind);
  return { items: found, provider };
}

async function identifyWithOpenAI(images: string[], kind?: string) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  const content: unknown[] = [{ type: "text", text: promptsFor(kind).scan }];
  for (const image of images) {
    content.push({ type: "image_url", image_url: { url: `data:image/jpeg;base64,${image}` } });
  }
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_VISION_MODEL || "gpt-4o-mini",
      messages: [{ role: "user", content }],
      temperature: 0,
    }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return { items: parseItemList(data.choices?.[0]?.message?.content || "", kind), provider: "OpenAI" };
}

export async function identifyPantryItems(images: string[], tiles: string[] = [], onItems?: OnItems, kind?: string) {
  const ollama = await identifyWithOllama(images, tiles, onItems, kind).catch(() => null);
  if (ollama && ollama.items.length) return ollama;
  const openai = await identifyWithOpenAI([...images, ...tiles], kind).catch(() => null);
  if (openai && openai.items.length) {
    onItems?.(openai.items, openai.provider);
    return openai;
  }
  if (ollama) return ollama;
  if (openai) return openai;
  const err = new Error(
    lastOllamaError ||
      "No vision model available. Install Ollama and pull qwen3-vl:8b (`ollama pull qwen3-vl:8b-instruct`), or set OPENAI_API_KEY in .env.",
  );
  (err as Error & { status: number }).status = 503;
  throw err;
}
