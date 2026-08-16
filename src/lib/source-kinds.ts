import { isFoodCreator } from "@/lib/food-creators";
import { SIGNATURE_DISHES } from "@/lib/providers/chefs";

export type SourceKind = "country" | "person" | "company" | "website";

export const SOURCE_KINDS: { id: SourceKind; label: string }[] = [
  { id: "country", label: "Country" },
  { id: "person", label: "People" },
  { id: "company", label: "Companies" },
  { id: "website", label: "Websites" },
];

const COUNTRIES = new Set(
  [
    "algerian", "american", "argentinian", "argentina", "australian", "british", "canadian", "chinese",
    "croatian", "dutch", "netherlands", "egyptian", "filipino", "france", "french", "greek", "india",
    "indian", "irish", "italian", "jamaican", "japanese", "kenyan", "malaysian", "mexican", "moroccan",
    "norway", "norwegian", "polish", "portuguese", "russian", "saudi arabian", "slovak", "slovakia",
    "spanish", "syrian", "thai", "tunisian", "turkish", "ukrainian", "united states", "uruguayan",
    "venezuela", "venezuelan", "vietnamese", "korean", "german", "brazilian", "peruvian", "ethiopian",
    "lebanese", "persian", "israeli", "swedish", "hungarian", "cuban", "chilean", "colombian",
    "taiwanese", "singaporean", "indonesian", "nepalese", "pakistani", "bangladeshi", "nigerian",
    "ghanaian", "south african", "hawaiian", "caribbean", "mediterranean", "middle eastern", "nordic",
    "tex-mex", "cajun", "creole",
  ],
);

const COMPANIES = new Set([
  "themealdb", "house", "house pack", "homemade sauces", "sauce recipes", "food network", "allrecipes", "nyt cooking", "ny times cooking",
  "tasty", "bon appetit", "bon appétit", "serious eats", "epicurious", "america's test kitchen",
  "cook's illustrated", "food52", "budget bytes", "smitten kitchen", "minimalist baker",
  "bbc good food", "simply recipes", "allrecipes", "all recipes", "real simple", "chowhound",
]);

const COMPANY_HOSTS: Record<string, string> = {
  "bbcgoodfood.com": "BBC Good Food",
  "bbc.co.uk": "BBC",
  "allrecipes.com": "Allrecipes",
  "allrecipes.co.uk": "Allrecipes",
  "simplyrecipes.com": "Simply Recipes",
  "thespruceeats.com": "The Spruce Eats",
  "delish.com": "Delish",
  "food.com": "Food.com",
  "geniuskitchen.com": "Food.com",
  "cookpad.com": "Cookpad",
  "olivemagazine.com": "Olive Magazine",
  "goya.es": "Goya",
  "foodnetwork.com": "Food Network",
  "nytimes.com": "NYT Cooking",
  "bonappetit.com": "Bon Appétit",
  "seriouseats.com": "Serious Eats",
  "epicurious.com": "Epicurious",
  "tasty.co": "Tasty",
  "themealdb.com": "TheMealDB",
  "theunitools.com": "UniTools",
  "cooking.nytimes.com": "NYT Cooking",
  "thekitchn.com": "The Kitchn",
  "tasteofhome.com": "Taste of Home",
  "tastemade.com": "Tastemade",
  "tasteatlas.com": "TasteAtlas",
  "greatbritishchefs.com": "Great British Chefs",
  "deliciousmagazine.co.uk": "Delicious",
  "delicious.com.au": "Delicious",
  "goodtoknow.co.uk": "GoodtoKnow",
  "theguardian.com": "The Guardian",
  "telegraph.co.uk": "The Telegraph",
  "dailymail.co.uk": "Daily Mail",
  "saveur.com": "Saveur",
  "leitesculinaria.com": "Leite's Culinaria",
  "joyofbaking.com": "Joy of Baking",
  "skinnytaste.com": "Skinnytaste",
  "gimmesomeoven.com": "Gimme Some Oven",
  "themediterraneandish.com": "The Mediterranean Dish",
  "recipetineats.com": "RecipeTin Eats",
  "rasamalaysia.com": "Rasa Malaysia",
  "panlasangpinoy.com": "Panlasang Pinoy",
  "vegrecipesofindia.com": "Veg Recipes of India",
  "sainsburysmagazine.co.uk": "Sainsbury's Magazine",
  "realfood.tesco.com": "Tesco Real Food",
  "rivercottage.net": "River Cottage",
  "ricardocuisine.com": "Ricardo",
  "cookstr.com": "Cookstr",
  "tiphero.com": "TipHero",
  "tablespoon.com": "Tablespoon",
  "instagram.com": "Instagram",
  "youtube.com": "YouTube",
  "facebook.com": "Facebook",
  "twitter.com": "Twitter",
  "x.com": "Twitter",
  "tiktok.com": "TikTok",
};

function keyOf(name: string) {
  return name.trim().toLowerCase();
}

export function kindOfFeed(name: string): SourceKind {
  const key = keyOf(name);
  if (COUNTRIES.has(key)) return "country";
  if (COMPANIES.has(key)) return "company";
  if (SIGNATURE_DISHES[key] || isFoodCreator(name)) return "person";
  if (key.includes(".") || key === "wikipedia") return "website";
  if (/^[a-z]+(?: [a-z'.-]+){1,3}$/.test(key)) return "person";
  return "country";
}

export function publisherOf(sourceName: string): { name: string; kind: SourceKind } | null {
  const raw = sourceName.trim();
  if (!raw || raw === "House pack") return null;
  const host = keyOf(raw).replace(/^www\./, "");
  if (COMPANY_HOSTS[host]) return { name: COMPANY_HOSTS[host], kind: "company" };
  if (COMPANIES.has(host) || host === "themealdb") return { name: raw === "TheMealDB" ? "TheMealDB" : raw, kind: "company" };
  if (host.includes(".")) return { name: host, kind: "website" };
  if (host === "wikipedia") return { name: "Wikipedia", kind: "website" };
  return null;
}
