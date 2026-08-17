export type ReceiptLine = {
  name: string;
  price: number;
  quantity: number;
  unit: string;
};

export type ReceiptRead = {
  store: string;
  date: string;
  items: ReceiptLine[];
};

function money(n: number) {
  if (!Number.isFinite(n) || n <= 0 || n > 500) return 0;
  return Math.round(n * 100) / 100;
}

function cleanStore(raw: string) {
  return raw.replace(/\s+/g, " ").trim().slice(0, 48);
}

function cleanItem(raw: string) {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 48);
}

export function parseReceiptJson(raw: string): ReceiptRead {
  const trimmed = raw.trim().replace(/^```(?:json)?\s*|\s*```$/g, "");
  const start = Math.min(...["{", "["].map((ch) => {
    const i = trimmed.indexOf(ch);
    return i === -1 ? trimmed.length : i;
  }));
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(start < trimmed.length ? trimmed.slice(start) : trimmed);
  } catch {
    parsed = null;
  }
  const obj = Array.isArray(parsed) ? { items: parsed } : parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  const items: ReceiptLine[] = [];
  const rows = Array.isArray(obj.items) ? obj.items : Array.isArray(obj.lines) ? obj.lines : [];
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const rec = row as Record<string, unknown>;
    const name = cleanItem(String(rec.name || rec.item || ""));
    const price = money(Number(rec.price ?? rec.total ?? rec.amount));
    if (!name || name.length < 2 || !price) continue;
    if (/^(tax|total|subtotal|tender|change|coupon|savings|debit|credit|cash|bag|fee|tip)$/.test(name)) continue;
    if (/\b(delivery fee|service fee|dasher tip|driver tip|convenience fee|small order|priority fee)\b/.test(name)) continue;
    items.push({
      name,
      price,
      quantity: Number(rec.quantity || rec.qty) > 0 ? Number(rec.quantity || rec.qty) : 1,
      unit: String(rec.unit || "item").trim().slice(0, 16) || "item",
    });
  }
  const dateRaw = String(obj.date || obj.bought_at || "");
  const date = /^\d{4}-\d{2}-\d{2}$/.test(dateRaw) ? dateRaw : "";
  return { store: cleanStore(String(obj.store || obj.merchant || "")), date, items };
}

const RECEIPT_PROMPT = `Read this grocery receipt or past order (paper receipt, Target order, Walmart order, or DoorDash order).
Reply with JSON only, no markdown:
{"store":"Target","date":"2026-08-01","items":[{"name":"whole milk","price":3.49,"quantity":1}]}
Store is the grocer or app: Publix, Target, Walmart, Winn Dixie, Aldi, DoorDash, or the printed name.
If it is DoorDash, use "DoorDash" or "DoorDash — restaurant".
Date is YYYY-MM-DD if shown, else "".
Items are what was bought, with the line price in US dollars.
Name the food, not the SKU. Skip tax, tip, delivery fee, service fee, dasher tip, total, subtotal, coupons, bags, and gift cards.`;

function hostCandidates() {
  const env = (process.env.OLLAMA_HOST || "").trim().replace(/\/$/, "");
  return [...new Set([env, "http://127.0.0.1:11434", "http://host.docker.internal:11434"].filter(Boolean))];
}

async function ollamaHost() {
  for (const host of hostCandidates()) {
    try {
      const res = await fetch(`${host}/api/tags`, { signal: AbortSignal.timeout(2500) });
      if (res.ok) return host;
    } catch {
      /* next */
    }
  }
  return hostCandidates()[0];
}

async function ollamaVisionModel(host: string) {
  try {
    const res = await fetch(`${host}/api/tags`, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const data = (await res.json()) as { models?: { name: string }[] };
    const names = (data.models || []).map((m) => m.name);
    for (const want of ["qwen3-vl:8b-instruct", "qwen3-vl:4b-instruct", "qwen2.5vl:7b", "qwen2.5vl", "llama3.2-vision", "llava", "qwen3-vl"]) {
      const hit = names.find((n) => n === want || n.startsWith(`${want}:`));
      if (hit) return hit;
    }
  } catch {
    return null;
  }
  return null;
}

function promptWithNote(note: string) {
  const extra = note.trim();
  return extra ? `${RECEIPT_PROMPT}\n\nOrder text:\n${extra.slice(0, 12000)}` : RECEIPT_PROMPT;
}

async function ollamaChatModel(host: string) {
  const vision = await ollamaVisionModel(host);
  if (vision) return vision;
  try {
    const res = await fetch(`${host}/api/tags`, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const data = (await res.json()) as { models?: { name: string }[] };
    return data.models?.[0]?.name || null;
  } catch {
    return null;
  }
}

async function readWithOllama(images: string[], note = "") {
  const host = await ollamaHost();
  const model = images.length ? await ollamaVisionModel(host) : await ollamaChatModel(host);
  if (!model) return null;
  const prompt = promptWithNote(note);
  let raw = "";
  if (!images.length) {
    const res = await fetch(`${host}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        stream: false,
        format: "json",
        think: false,
        options: { temperature: 0, num_predict: 1600 },
        messages: [{ role: "user", content: prompt }],
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { message?: { content?: string } };
    raw = data.message?.content || "";
  } else {
    for (const image of images.slice(0, 4)) {
      const res = await fetch(`${host}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          stream: false,
          format: "json",
          think: false,
          options: { temperature: 0, num_predict: 1600 },
          messages: [{ role: "user", content: prompt, images: [image] }],
        }),
      });
      if (!res.ok) continue;
      const data = (await res.json()) as { message?: { content?: string } };
      raw += `\n${data.message?.content || ""}`;
    }
  }
  const parsed = parseReceiptJson(raw);
  if (!parsed.items.length) return null;
  return { ...parsed, provider: `Ollama ${model}` };
}

async function readWithOpenAI(images: string[], note = "") {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  const content: unknown[] = [{ type: "text", text: promptWithNote(note) }];
  for (const image of images.slice(0, 4)) {
    content.push({ type: "image_url", image_url: { url: `data:image/jpeg;base64,${image}` } });
  }
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_VISION_MODEL || "gpt-4o-mini",
      messages: [{ role: "user", content }],
      temperature: 0,
      response_format: { type: "json_object" },
    }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const parsed = parseReceiptJson(data.choices?.[0]?.message?.content || "");
  if (!parsed.items.length) return null;
  return { ...parsed, provider: "OpenAI" };
}

export async function identifyReceipt(images: string[], note = "") {
  const pasted = note.trim();
  if (!images.length && !pasted) {
    const err = new Error("Add a photo or paste an order");
    (err as Error & { status: number }).status = 400;
    throw err;
  }
  if (pasted) {
    const direct = parseReceiptJson(pasted);
    if (direct.items.length) return { ...direct, provider: "Pasted order" };
  }
  const ollama = await readWithOllama(images, pasted).catch(() => null);
  if (ollama) return ollama;
  const openai = await readWithOpenAI(images, pasted).catch(() => null);
  if (openai) return openai;
  const err = new Error(
    images.length
      ? "Those photos don’t look like a grocery receipt. Use Identify the pantry or Identify the fridge for shelf photos."
      : "Could not read that order. Paste more of the Target, Walmart, or DoorDash text, or photo the paper receipt.",
  );
  (err as Error & { status: number }).status = 503;
  throw err;
}
