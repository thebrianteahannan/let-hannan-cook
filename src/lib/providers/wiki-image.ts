import { titleFitsPhoto } from "@/lib/photo-fit";

type WikiQuery = {
  query?: {
    pages?: Record<
      string,
      {
        title?: string;
        fullurl?: string;
        original?: { source: string };
        thumbnail?: { source: string };
      }
    >;
  };
};

const UA = "LetHannanCook/1.0 (household LAN recipe app)";

export async function wikiDishImage(title: string): Promise<{ imageUrl: string; sourceUrl: string; sourceName: string } | null> {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    origin: "*",
    generator: "search",
    gsrsearch: `${title} food`,
    gsrlimit: "1",
    prop: "pageimages|info",
    inprop: "url",
    piprop: "original|thumbnail",
    pithumbsize: "800",
  });
  const res = await fetch(`https://en.wikipedia.org/w/api.php?${params}`, {
    headers: { "User-Agent": UA },
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = (await res.json()) as WikiQuery;
  const page = Object.values(data.query?.pages || {})[0];
  const imageUrl = page?.original?.source || page?.thumbnail?.source || "";
  if (!imageUrl || !page) return null;
  return {
    imageUrl,
    sourceUrl: page.fullurl || `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`,
    sourceName: "Wikipedia",
  };
}

type CommonsPage = {
  title?: string;
  imageinfo?: { url?: string; thumburl?: string; mime?: string; size?: number }[];
};

export async function wikiCommonsImage(query: string, fit = ""): Promise<string | null> {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    origin: "*",
    generator: "search",
    gsrsearch: query,
    gsrnamespace: "6",
    gsrlimit: "8",
    prop: "imageinfo",
    iiprop: "url|mime|size",
    iiurlwidth: "900",
  });
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, {
    headers: { "User-Agent": UA },
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { query?: { pages?: Record<string, CommonsPage> } };
  const pages = Object.values(data.query?.pages || {});
  for (const page of pages) {
    const info = page.imageinfo?.[0];
    const title = (page.title || "").toLowerCase();
    if (!info) continue;
    if (!/^image\/(jpeg|png|webp)/.test(info.mime || "")) continue;
    if ((info.size || 0) < 8000) continue;
    if (/icon|logo|flag|map\.|diagram|symbol|coat of arms|svg/.test(title)) continue;
    if (fit && !titleFitsPhoto(fit, title)) continue;
    return info.thumburl || info.url || null;
  }
  return null;
}

export async function wikiFoodImage(name: string) {
  const commons = await wikiCommonsImage(`${name} food`);
  if (commons) return commons;
  const page = await wikiDishImage(`${name} food`);
  if (page?.imageUrl) return page.imageUrl;
  const again = await wikiCommonsImage(name);
  if (again) return again;
  return (await wikiDishImage(name))?.imageUrl || null;
}
