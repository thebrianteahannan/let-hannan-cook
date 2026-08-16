import { getDb } from "@/lib/db";
import { kindOfFeed, publisherOf } from "@/lib/source-kinds";

export type CopyrightFlag = "named-person" | "commercial-publisher" | "copied-method" | "source-page" | "social";
export type CopyrightRisk = "high" | "medium" | "review";

export type CopyrightRecipe = {
  id: number;
  title: string;
  feedName: string;
  sourceName: string;
  sourceUrl: string;
  active: boolean;
  flags: CopyrightFlag[];
  risk: CopyrightRisk;
  reasons: string[];
};

export type CopyrightGroup = {
  key: string;
  name: string;
  risk: CopyrightRisk;
  flags: CopyrightFlag[];
  reasons: string[];
  recipes: CopyrightRecipe[];
};

const HOUSE_FEEDS = new Set(["house", "homemade sauces"]);
const HOUSE_SOURCES = new Set(["", "house", "house pack"]);
const SOCIAL_HOSTS = new Set(["youtube.com", "youtu.be", "instagram.com", "facebook.com", "tiktok.com", "twitter.com", "x.com"]);
const CATALOG_HOSTS = new Set(["themealdb.com", "theunitools.com", "wikipedia.org", "wikimedia.org"]);

function isWikiHost(host: string) {
  return host === "wikipedia.org" || host.endsWith(".wikipedia.org") || host === "wikimedia.org" || host.endsWith(".wikimedia.org");
}

function isCatalogHost(host: string) {
  return CATALOG_HOSTS.has(host) || isWikiHost(host);
}
const HIGH_HOSTS = new Set([
  "nytimes.com",
  "cooking.nytimes.com",
  "seriouseats.com",
  "bonappetit.com",
  "epicurious.com",
  "foodnetwork.com",
  "americastestkitchen.com",
  "bbcgoodfood.com",
  "bbc.co.uk",
  "theguardian.com",
  "saveur.com",
]);
const HIGH_NAMES = new Set([
  "nyt cooking",
  "ny times cooking",
  "bon appetit",
  "bon appétit",
  "food network",
  "serious eats",
  "epicurious",
  "america's test kitchen",
  "cook's illustrated",
  "bbc good food",
  "the guardian",
]);

export function hostOf(url: string) {
  const raw = url.trim();
  if (!raw) return "";
  try {
    return new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

export function isHouseRecipe(feedName: string, sourceName: string) {
  return HOUSE_FEEDS.has(feedName.trim().toLowerCase()) && HOUSE_SOURCES.has(sourceName.trim().toLowerCase());
}

function isHighPublisher(feedName: string, sourceName: string, host: string) {
  const names = [feedName, sourceName].map((s) => s.trim().toLowerCase());
  if (names.some((n) => HIGH_NAMES.has(n))) return true;
  if (HIGH_HOSTS.has(host)) return true;
  const pub = publisherOf(sourceName);
  return Boolean(pub && HIGH_NAMES.has(pub.name.toLowerCase()));
}

function rank(risk: CopyrightRisk) {
  return risk === "high" ? 0 : risk === "medium" ? 1 : 2;
}

function worse(a: CopyrightRisk, b: CopyrightRisk): CopyrightRisk {
  return rank(a) <= rank(b) ? a : b;
}

export function flagsFor(row: {
  feedName: string;
  sourceName: string;
  sourceUrl: string;
  instructionLen: number;
}): { flags: CopyrightFlag[]; risk: CopyrightRisk | null; reasons: string[] } {
  if (isHouseRecipe(row.feedName, row.sourceName)) return { flags: [], risk: null, reasons: [] };
  const flags: CopyrightFlag[] = [];
  const reasons: string[] = [];
  const host = hostOf(row.sourceUrl);
  const feedKind = kindOfFeed(row.feedName);
  if (feedKind === "person") {
    flags.push("named-person");
    reasons.push(`Attributed to ${row.feedName.trim() || "a named cook"}. That cook may own the method or the name on the dish.`);
  }
  if (isHighPublisher(row.feedName, row.sourceName, host)) {
    flags.push("commercial-publisher");
    reasons.push("Looks like a commercial or paywalled publisher. Those usually keep copyright on the write-up.");
  }
  if (row.instructionLen >= 80) {
    flags.push("copied-method");
    reasons.push("Has a full method, not a house-written pack. Public catalogs often copy that text from somewhere else.");
  }
  if (host && SOCIAL_HOSTS.has(host)) {
    flags.push("social");
    reasons.push("Tied to YouTube, Instagram, or another social page.");
  } else if (row.sourceUrl.trim() && host && !isCatalogHost(host)) {
    flags.push("source-page");
    reasons.push(`Points at ${host}. That page is likely someone else's recipe.`);
  }
  if (!flags.length) return { flags: [], risk: null, reasons: [] };
  const risk: CopyrightRisk =
    flags.includes("named-person") || flags.includes("commercial-publisher")
      ? "high"
      : flags.includes("social") || flags.includes("source-page")
        ? "medium"
        : "review";
  return { flags, risk, reasons };
}

function groupName(row: CopyrightRecipe) {
  if (row.flags.includes("named-person") && row.feedName.trim()) return row.feedName.trim();
  if (row.flags.includes("commercial-publisher")) {
    const pub = publisherOf(row.sourceName);
    if (pub) return pub.name;
    if (HIGH_NAMES.has(row.feedName.trim().toLowerCase())) return row.feedName.trim();
  }
  const host = hostOf(row.sourceUrl);
  if (host && !isCatalogHost(host)) return host;
  return row.feedName.trim() || "Imported catalog";
}

export function reviewCopyright() {
  const rows = getDb()
    .prepare(
      `SELECT id, title, source_name AS sourceName, source_url AS sourceUrl, feed_name AS feedName,
              LENGTH(instructions) AS instructionLen, active
       FROM recipes
       ORDER BY title`,
    )
    .all() as {
      id: number;
      title: string;
      sourceName: string;
      sourceUrl: string;
      feedName: string;
      instructionLen: number;
      active: number;
    }[];
  let house = 0;
  const flagged: CopyrightRecipe[] = [];
  for (const row of rows) {
    const hit = flagsFor(row);
    if (!hit.risk) {
      house += 1;
      continue;
    }
    flagged.push({
      id: row.id,
      title: row.title,
      feedName: row.feedName || "House",
      sourceName: row.sourceName || "",
      sourceUrl: row.sourceUrl || "",
      active: Boolean(row.active),
      flags: hit.flags,
      risk: hit.risk,
      reasons: hit.reasons,
    });
  }
  const groups = new Map<string, CopyrightGroup>();
  for (const recipe of flagged) {
    const name = groupName(recipe);
    const key = name.toLowerCase();
    const cur = groups.get(key) || { key, name, risk: recipe.risk, flags: [], reasons: [], recipes: [] };
    cur.recipes.push(recipe);
    cur.risk = worse(cur.risk, recipe.risk);
    for (const flag of recipe.flags) if (!cur.flags.includes(flag)) cur.flags.push(flag);
    for (const reason of recipe.reasons) if (!cur.reasons.includes(reason)) cur.reasons.push(reason);
    groups.set(key, cur);
  }
  const list = [...groups.values()].sort((a, b) => rank(a.risk) - rank(b.risk) || b.recipes.length - a.recipes.length || a.name.localeCompare(b.name));
  return {
    disclaimer:
      "This is a house checklist, not legal advice. It flags recipes that look copied from a named cook, a publisher, or a public catalog. House-written packs are counted as clear. Before a public launch, have a lawyer look at anything you want to keep.",
    summary: {
      flagged: flagged.length,
      high: flagged.filter((row) => row.risk === "high").length,
      medium: flagged.filter((row) => row.risk === "medium").length,
      review: flagged.filter((row) => row.risk === "review").length,
      house,
      hidden: flagged.filter((row) => !row.active).length,
    },
    groups: list,
  };
}
