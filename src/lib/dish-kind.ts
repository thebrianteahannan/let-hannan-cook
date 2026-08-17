import { decodeHtml } from "@/lib/format";

export type DishKind = "meal" | "sauce" | "dessert";

function tidy(title: string) {
  return decodeHtml(title)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[^a-z0-9\s']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isSauceTitle(title: string) {
  const t = tidy(title);
  if (
    /(sauce|pesto|gravy|dressing|vinaigrette|aioli|chimichurri|hollandaise|bearnaise|marinara|alfredo|romesco|mustard)$/.test(t)
  ) {
    return true;
  }
  return /^(salsa( verde| roja)?|pico de gallo|tzatziki|mole( negro| poblano)?|teriyaki|hoisin|bechamel|veloute|nuoc cham|ssamjang|puttanesca|arrabbiata)$/.test(
    t,
  );
}

export function isSavoryNotDessert(title: string) {
  const t = tidy(title);
  if (/\b(crab cakes?|fish cakes?|rice cakes?|potato cakes?|cod cakes?|salmon cakes?|tuna cakes?)\b/.test(t)) return true;
  if (
    /\b(pot pies?|shepherd'?s pies?|cottage pies?|meat pies?|chicken pies?|turkey pies?|steak pies?|fish pies?|pork pies?|beef pies?|kidney pies?|stargazy pies?|burrito pies?|taco pies?|chili pies?)\b/.test(
      t,
    )
  ) {
    return true;
  }
  if (/\b(beef|lamb|pork|steak|kidney|chicken|turkey|fish|salmon|oyster|cheddar|bacon)\b.{0,48}\bpies?\b/.test(t)) return true;
  if (/\b(quiche|frittata|yorkshire puddings?|black puddings?|blood puddings?)\b/.test(t)) return true;
  if (/\b(pizza tart|ham tart|artichoke.{0,40}tart)\b/.test(t)) return true;
  return false;
}

export function isDessertTitle(title: string) {
  const t = tidy(title);
  if (isSauceTitle(title) || isSavoryNotDessert(title)) return false;
  if (
        /\b(cheesecakes?|cupcakes?|brownies?|blondies?|tiramisu|ice cream|gelato|sorbets?|sundaes?|mousses?|cobblers?|donuts?|doughnuts?|eclairs?|churros?|baklava|cannoli|macarons?|macaroons?|trifles?|pavlovas?|creme brulee|panna cotta|flans?|fudges?|biscotti|shortbread|snickerdoodles?|whoopie|tres leches|affogato|semifreddo|kulfi|beignets?|cronuts?|nanaimo|s'?mores?|rice krispies?|pizookie|gateaux?|(sacher)?tortes?|strudels?|scones?|parfaits?|profiteroles?|fondant|petit fours?|banoffee|melktert)\b/.test(
      t,
    )
  ) {
    return true;
  }
  if (/\b(cakes?|cookies?)\b/.test(t)) return true;
  if (/\b(puddings?|custards?)\b/.test(t)) return true;
  if (/\b(pies?|tarts?|galettes?|crumbles?|crisp|turnovers?)\b/.test(t)) return true;
  if (/\bmuffins?\b/.test(t) && !/\b(english muffin|feta|beetroot|pizza)\b/.test(t)) return true;
  if (/\b(chocolate bark|chocolate covered|pastel de nata)\b/.test(t)) return true;
  return /\bdessert\b/.test(t);
}

export function dishKindOf(title: string, category = ""): DishKind {
  if (isSauceTitle(title)) return "sauce";
  if (category.trim().toLowerCase() === "dessert" || isDessertTitle(title)) return "dessert";
  return "meal";
}

export function isSauceFeed(name: string) {
  const k = name.trim().toLowerCase();
  return k === "sauce recipes" || k === "homemade sauces" || /\bsauce recipes?\b/.test(k);
}
