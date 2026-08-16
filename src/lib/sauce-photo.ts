import { titleFitsPhoto } from "@/lib/photo-fit";
import { wikiCommonsImage, wikiDishImage } from "@/lib/providers/wiki-image";

const BRANDS =
  /\b(heinz|duke'?s?|hellmann'?s?|kewpie|hidden valley|huy fong|nando'?s?|mae ploy|lao gan ma|rao'?s?|prego|ragu|pace|herdez|frank'?s?|redhot|cholula|tabasco|valentina|tapatio|el yucateco|texas pete|crystal|sweet baby ray'?s?|chick-?fil-?a|big mac)\b/gi;

const ALIASES: Record<string, string[]> = {
  "franks redhot": ["buffalo sauce", "hot sauce"],
  "frank's redhot": ["buffalo sauce", "hot sauce"],
  "heinz ketchup": ["ketchup", "tomato ketchup"],
  "duke's mayo": ["mayonnaise"],
  "hellmann's mayo": ["mayonnaise"],
  "kewpie mayo": ["kewpie mayonnaise", "japanese mayonnaise"],
  "sweet baby ray's": ["barbecue sauce"],
  "hidden valley ranch": ["ranch dressing"],
  "huy fong sriracha": ["sriracha"],
  "nando's peri peri": ["peri peri sauce", "piri piri"],
  "mae ploy sweet chili": ["sweet chili sauce"],
  "lao gan ma": ["chili crisp", "chili oil"],
  "rao's marinara": ["marinara"],
  "a1 sauce": ["steak sauce"],
  "hp sauce": ["brown sauce"],
  "texas pete": ["hot sauce"],
  "crystal hot sauce": ["louisiana hot sauce", "hot sauce"],
  "chick-fil-a sauce": ["dipping sauce"],
  "big mac sauce": ["thousand island", "special sauce"],
  "bbq sauce": ["barbecue sauce"],
  "honey bbq": ["honey barbecue sauce", "barbecue sauce"],
  "maple bbq": ["barbecue sauce"],
  "yum yum sauce": ["japanese steakhouse sauce"],
  "white sauce hibachi": ["yum yum sauce"],
};

function keyOf(name: string) {
  return name.toLowerCase().replace(/['’]/g, "'").replace(/\s+/g, " ").trim();
}

function stripBrands(name: string) {
  const next = name.replace(BRANDS, " ").replace(/\s+/g, " ").trim();
  return next.length > 2 ? next : name.trim();
}

export function saucePhotoQueries(name: string) {
  const raw = name.trim().replace(/\s+/g, " ");
  if (raw.length < 2) return [];
  const stripped = stripBrands(raw);
  const bbq = stripped.replace(/\bbbq\b/gi, "barbecue");
  const mayo = /\bmayo\b/i.test(stripped) && !/mayonnaise/i.test(stripped) ? stripped.replace(/\bmayo\b/gi, "mayonnaise") : "";
  const withSauce = /sauce|dressing|gravy|salsa|aioli|pesto|ketchup|mustard|relish|jus|mayo|miso|mole$/i.test(stripped)
    ? stripped
    : `${stripped} sauce`;
  const extra = ALIASES[keyOf(raw)] || ALIASES[keyOf(stripped)] || [];
  return [...new Set([raw, stripped, bbq, mayo, withSauce, ...extra].map((row) => row.trim()).filter((row) => row.length > 2))];
}

export function sauceImageFits(name: string, imageUrl: string) {
  if (!imageUrl) return false;
  return saucePhotoQueries(name).some((query) => titleFitsPhoto(query, imageUrl));
}

export async function lookupSaucePhoto(name: string) {
  const queries = saucePhotoQueries(name);
  for (const q of queries) {
    const tagged = /sauce|dressing|gravy|salsa/i.test(q) ? q : `${q} sauce`;
    const commons = (await wikiCommonsImage(tagged, q)) || (await wikiCommonsImage(q, q));
    if (commons) return commons;
    const page = await wikiDishImage(q);
    if (page?.imageUrl && sauceImageFits(name, page.imageUrl)) return page.imageUrl;
  }
  return "";
}
