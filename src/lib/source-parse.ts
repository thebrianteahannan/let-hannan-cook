import { FOOD_CREATORS } from "./food-creators";
import { SIGNATURE_DISHES } from "./providers/chefs";

export type SuggestedKind = "person" | "youtube" | "instagram" | "website";

export type ParsedSource = {
  name: string;
  url: string;
  kind: SuggestedKind;
  social: boolean;
};

function bad(message: string, status: number) {
  const err = new Error(message);
  (err as Error & { status: number }).status = status;
  return err;
}

function titleCase(s: string) {
  return s
    .replace(/[._-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

function compact(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function nameFromHandle(handle: string) {
  const raw = handle.replace(/^@/, "").trim();
  const key = compact(raw);
  if (!key) return titleCase(raw);
  const exact = FOOD_CREATORS.find((row) => compact(row.name) === key);
  if (exact) return exact.name;
  const loose = FOOD_CREATORS.find((row) => {
    const n = compact(row.name);
    if (key.length >= 6 && (n.includes(key) || key.includes(n))) return true;
    return row.name
      .toLowerCase()
      .split(/\s+/)
      .filter((part) => part.length > 3)
      .some((part) => key.includes(compact(part)));
  });
  if (loose) return loose.name;
  const chef = Object.keys(SIGNATURE_DISHES).find((k) => {
    const n = compact(k);
    return n === key || (key.length >= 6 && (n.includes(key) || key.includes(n)));
  });
  return chef ? titleCase(chef) : titleCase(raw);
}

function asUrl(raw: string) {
  if (/^https?:\/\//i.test(raw)) return raw;
  if (/^(youtube\.com|youtu\.be|m\.youtube\.com|instagram\.com|www\.)/i.test(raw)) return `https://${raw}`;
  return "";
}

export function parseSourceSuggestion(raw: string): ParsedSource {
  const text = raw.trim();
  if (text.length < 2) throw bad("Enter a cook, YouTube channel, or Instagram page", 400);
  if (/^@[\w.]+$/.test(text)) {
    const handle = text.slice(1);
    return { name: nameFromHandle(handle), url: `https://www.instagram.com/${handle}/`, kind: "instagram", social: true };
  }
  const href = asUrl(text);
  if (!href) return { name: text.replace(/\s+/g, " "), url: "", kind: "person", social: false };

  let parsed: URL;
  try {
    parsed = new URL(href);
  } catch {
    throw bad("That does not look like a name or link", 400);
  }
  const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
  const parts = parsed.pathname.replace(/\/+$/, "").split("/").filter(Boolean);

  if (host === "youtu.be") throw bad("Paste the channel, not a single video.", 400);
  if (host === "youtube.com" || host === "m.youtube.com") {
    if (parts[0] === "channel") throw bad("Paste the channel @handle or name, not a channel ID.", 400);
    if (parts[0] === "watch" || parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live") {
      throw bad("Paste the channel, not a single video.", 400);
    }
    const handle = parts[0]?.startsWith("@") ? parts[0] : parts[0] === "c" || parts[0] === "user" ? parts[1] || "" : parts[0] || "";
    if (!handle) throw bad("Need a YouTube @handle or channel name.", 400);
    return { name: nameFromHandle(handle), url: parsed.toString(), kind: "youtube", social: true };
  }
  if (host === "instagram.com" || host === "instagr.am") {
    const skip = new Set(["p", "reel", "reels", "stories", "tv", "explore"]);
    if (skip.has((parts[0] || "").toLowerCase())) throw bad("Paste the Instagram profile, not a post.", 400);
    const handle = (parts[0] || "").replace(/^@/, "");
    if (!handle) throw bad("Need an Instagram username.", 400);
    return { name: nameFromHandle(handle), url: `https://www.instagram.com/${handle}/`, kind: "instagram", social: true };
  }
  return { name: nameFromHandle(parts[0] || host.split(".")[0] || text), url: parsed.toString(), kind: "website", social: false };
}
