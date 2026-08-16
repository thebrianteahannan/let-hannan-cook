export type FeatureWho = "everyone" | "admin";

export type HouseFeature = {
  name: string;
  where: string;
  who: FeatureWho;
  quiet?: boolean;
  blurb: string;
};

export type FeatureGroup = {
  id: string;
  title: string;
  intro: string;
  items: HouseFeature[];
};

export const HOUSE_FEATURES: FeatureGroup[] = [
  {
    id: "in",
    title: "Getting in",
    intro: "Each person signs in on the house Wi-Fi. Admin tools stay behind a second PIN.",
    items: [
      {
        name: "Sign in with a one-digit code",
        where: "Join",
        who: "everyone",
        blurb: "Pick your name and enter the code from Admin → People. House admins without a personal code use the house PIN (23). After sign-in you land on Cooking — what the house is making — then you can go look for something else if you want.",
      },
      {
        name: "Log out",
        where: "Bottom bar",
        who: "everyone",
        quiet: true,
        blurb: "Your name sits on the left of the nav. Log out is on the right, above the page links.",
      },
      {
        name: "Admin PIN every visit",
        where: "Top-right icon",
        who: "admin",
        blurb: "The gear at the top right opens Admin. It always asks for the PIN, even if you are already a house admin. Unlock lasts only while you stay on Admin.",
      },
    ],
  },
  {
    id: "vote",
    title: "Vote",
    intro: "Tinder-style decks. Likes and passes feed the leaderboards and birthday picks.",
    items: [
      {
        name: "Seven decks",
        where: "Vote",
        who: "everyone",
        blurb: "Recipes, foods, snacks, cuisines, drinks, desserts, and sauces. Each deck has its own like/pass history.",
      },
      {
        name: "Filters on a deck",
        where: "Vote",
        who: "everyone",
        quiet: true,
        blurb: "Recipes filter by cook/source. Foods filter by aisle. Snacks, drinks, desserts, and sauces filter by category.",
      },
      {
        name: "Undo and change a vote",
        where: "Vote",
        who: "everyone",
        quiet: true,
        blurb: "Undo the last swipe, or search Change vote to flip something you already liked or passed.",
      },
      {
        name: "Suggest a cook",
        where: "Vote · Admin → Sources",
        who: "everyone",
        quiet: true,
        blurb: "Type a cook or dish (Gordon Ramsay, Julia Child). Recipes and photos come from TheMealDB and Wikipedia — not Instagram or YouTube scrapes.",
      },
      {
        name: "Put a list up for a vote",
        where: "Vote · All / Available / Cooking / Cooked",
        who: "everyone",
        blurb: "Anyone can switch the house to vote on Available, Cooking, or Cooked. That deck is only those recipes. Likes and passes stay separate from the big catalog, so you can see how people feel about tonight's options or old favorites. Leaderboards can show that vote too.",
      },
    ],
  },
  {
    id: "boards",
    title: "Leaderboards",
    intro: "Shows in the nav only after someone has voted.",
    items: [
      {
        name: "Most and least liked",
        where: "Leaderboards",
        who: "everyone",
        blurb: "Same seven kinds as Vote. Recipe boards can show the catalog vote or the Available, Cooking, or Cooked vote. See who liked and who passed each card.",
      },
    ],
  },
  {
    id: "pantry",
    title: "Pantry",
    intro: "What is in the house right now — fridge, pantry shelves, spices, and the garden.",
    items: [
      {
        name: "Photo the fridge or shelves",
        where: "Pantry · plus icon",
        who: "everyone",
        quiet: true,
        blurb: "The plus in the top right opens Add items. Photograph the refrigerator and the dry pantry separately. Each save keeps the photos with that snapshot. Available still uses both lists as your items.",
      },
      {
        name: "Fridge and pantry lists",
        where: "Pantry → Fridge, Pantry",
        who: "everyone",
        quiet: true,
        blurb: "My Items is split: Fridge for cold food, Pantry for shelves. Recipe matching treats both as what you have.",
      },
      {
        name: "Spices and garden",
        where: "Pantry",
        who: "everyone",
        quiet: true,
        blurb: "Separate tabs from fridge and pantry photos. Type what you have; they count when matching recipes.",
      },
      {
        name: "Collective kitchens",
        where: "Pantry, Available, Cooked",
        who: "everyone",
        quiet: true,
        blurb: "In the collective uses every kitchen that is on. Just my pantry uses only yours. House leftovers stay with the first house admin, not a visiting guest.",
      },
      {
        name: "Do I have this?",
        where: "Pantry search",
        who: "everyone",
        quiet: true,
        blurb: "Look up an ingredient. Shows fridge, pantry, spices, garden, substitutes, and who can bring it from another kitchen.",
      },
      {
        name: "Freshness reminder",
        where: "Pantry, Available",
        who: "everyone",
        quiet: true,
        blurb: "Fridge photos older than about three days get a stale notice so Available does not trust an old fridge shot. Dry pantry snapshots do not use that timer.",
      },
      {
        name: "Add a receipt to this snapshot",
        where: "Pantry · plus icon, Fridge, or Pantry",
        who: "everyone",
        quiet: true,
        blurb: "Photo a grocery receipt or paste a Target, Walmart, or DoorDash order. Cold foods join Fridge, shelf foods join Pantry, spices go to My Spices. Leftovers stay. You do not re-photograph the fridge.",
      },
    ],
  },
  {
    id: "available",
    title: "Available",
    intro: "What we can make from the kitchens that are on.",
    items: [
      {
        name: "Recipes or sauces",
        where: "Available",
        who: "everyone",
        blurb: "Matches fridge, pantry shelves, spices, and garden. Tap a dish to read it, see missing items, and cost.",
      },
      {
        name: "Who's eating",
        where: "Available, Cooking · people icon",
        who: "everyone",
        quiet: true,
        blurb: "On Cooking, Who's eating and how you like to eat stay behind the people icon in the top right. Turn people on or off for tonight. Dishes that hit an eater's allergy are hidden. Eating styles bump matching dishes up on Available — they do not hide the rest. Eating is separate from whose kitchen is in the collective.",
      },
      {
        name: "Mark Cooking",
        where: "Available, Recipes, Cooked",
        who: "admin",
        blurb: "Only a house admin can mark what we will cook. Everyone can still open the Cooking list and see Cooking ✓.",
      },
    ],
  },
  {
    id: "cooking",
    title: "Cooking",
    intro: "The short list of what the house is making.",
    items: [
      {
        name: "Tonight's list",
        where: "Cooking",
        who: "everyone",
        blurb: "This is the first page after you sign in. Recipes marked Cooking from Available, Recipes, or Cooked. Who's eating still hides unsafe dishes. If you like the list, you are done. If not, Available and Recipes are next door.",
      },
      {
        name: "This week's nights",
        where: "Cooking · calendar and Mon–Sun chips",
        who: "everyone",
        quiet: true,
        blurb: "Tap Mon–Sun on a dish to put it on that night this week. Tap again to clear. The top-right calendar shows the week; tap a day and pick from Cooking. Anyone signed in can set the night.",
      },
      {
        name: "Shopping follows this list",
        where: "Shopping",
        who: "everyone",
        quiet: true,
        blurb: "Needed ingredients for Cooking recipes show up on Shopping automatically. Ingredients you Skip on a recipe stay off this list.",
      },
    ],
  },
  {
    id: "shopping",
    title: "Shopping",
    intro: "What to buy for the Cooking list, plus optional extras.",
    items: [
      {
        name: "Check off at the store",
        where: "Shopping",
        who: "everyone",
        blurb: "Anyone signed in can tick items as they go. Grouped by aisle.",
      },
      {
        name: "Add extras",
        where: "Shopping",
        who: "admin",
        blurb: "Only house admins can add extra items or delete those extras. Guests still check things off.",
      },
      {
        name: "Five-store estimates",
        where: "Shopping",
        who: "everyone",
        quiet: true,
        blurb: "Ballpark totals for Aldi, Walmart, Target, Winn Dixie, and Publix. Uses receipt prices when you have them, then a house scale. Nothing is scraped from a store site.",
      },
    ],
  },
  {
    id: "recipes",
    title: "Recipes",
    intro: "The full house catalog — search, categories, and a full readout.",
    items: [
      {
        name: "Search and categories",
        where: "Recipes",
        who: "everyone",
        blurb: "Browse by cuisine or search by name. Open a recipe for ingredients with prices, method, pantry match, and cost.",
      },
      {
        name: "Request a recipe",
        where: "Recipes",
        who: "everyone",
        blurb: "If a dish is not in the house yet, type the name. It waits on Suggestions for an admin to add or skip.",
      },
      {
        name: "Suggest this recipe",
        where: "Recipes",
        who: "admin",
        quiet: true,
        blurb: "House admins can upload a photo of a dish or card as a Suggest this recipe ping. It joins the Suggestions list.",
      },
      {
        name: "Back keeps your place",
        where: "Recipes, Cooked, Available, Cooking",
        who: "everyone",
        quiet: true,
        blurb: "Open a recipe and Back returns to the same list, search, and scroll spot. The list stays put instead of reloading.",
      },
      {
        name: "Cook along",
        where: "Any recipe readout",
        who: "everyone",
        quiet: true,
        blurb: "Cook this now walks the method like karaoke: gather, prep, do, wait. Voice on/off, pause, and it remembers if you leave the screen.",
      },
      {
        name: "Ingredient prices and skip",
        where: "Any recipe readout",
        who: "everyone",
        quiet: true,
        blurb: "Each ingredient shows its estimated price so you can see what makes a dish expensive. Skip means do not buy it — when you mark Cooking it stays off Shopping. Totals drop when you skip. Receipt prices when you have them, otherwise a house grocery estimate.",
      },
      {
        name: "Method on the source page",
        where: "Recipe readout",
        who: "everyone",
        quiet: true,
        blurb: "Some Forkify recipes keep the steps on the original site. We link out instead of copying the method.",
      },
      {
        name: "Mark cooked",
        where: "Recipe readout",
        who: "everyone",
        blurb: "Adds it to your Cooked archive. You can type a last cooked date or leave the one it fills in when you tap Cooked. House admins can also mark Cooking from here.",
      },
      {
        name: "Save a version",
        where: "Any recipe readout",
        who: "admin",
        blurb: "Copy a recipe and change only what is different — another French onion soup, a note like no wine or crockpot. The original stays put. Copies stay off the Vote All deck so you are not swiping the same soup five times.",
      },
    ],
  },
  {
    id: "cooked",
    title: "Cooked",
    intro: "What we have already made, with ranks and stars.",
    items: [
      {
        name: "Your archive and the house",
        where: "Cooked",
        who: "everyone",
        blurb: "Add from the catalog, drag to reorder your rank, and open a dish to cook it again.",
      },
      {
        name: "Versions of a dish",
        where: "Cooked",
        who: "everyone",
        quiet: true,
        blurb: "When you have cooked more than one version of the same dish, they sit in one group. Tap to see each version and the last cooked date.",
      },
      {
        name: "Collective cooked",
        where: "Cooked",
        who: "everyone",
        quiet: true,
        blurb: "Same kitchen toggles as Pantry. See everyone who is in the collective, or just yours.",
      },
      {
        name: "Star ratings",
        where: "Cooked, recipe readout",
        who: "everyone",
        quiet: true,
        blurb: "After it is marked Cooked, each person can give 1–5 stars. The house average shows names (Brian 5 · Vivian 4). Separate from Vote likes.",
      },
      {
        name: "Try next",
        where: "Cooked · sparkle button",
        who: "everyone",
        quiet: true,
        blurb: "Top-right sparkle suggests recipes like ones already on Cooked — same cuisine or protein, shared ingredients, and your stars. Skips dishes that hit who's-eating allergies. Nudges protein-forward plates when an athlete is marked as eating. Uses your cooked list, or the collective list if you have not added any yet.",
      },
    ],
  },
  {
    id: "suggestions",
    title: "Suggestions",
    intro: "Ask the house to add a cook, channel, or recipe. An admin decides what goes in.",
    items: [
      {
        name: "Suggest a source or recipe",
        where: "Suggestions",
        who: "everyone",
        blurb: "Anyone can suggest a YouTube channel, a cook, an Instagram page, or one recipe. We do not copy recipes off YouTube or Instagram. An admin reviews the list and chooses what to add from public catalogs.",
      },
    ],
  },
  {
    id: "birthday",
    title: "Birthday",
    intro: "Dates and a wishlist from things the house already votes on.",
    items: [
      {
        name: "Date and wishlist",
        where: "Birthday",
        who: "everyone",
        blurb: "Set month and day. Pick meals, desserts, drinks, and snacks you want. See upcoming house birthdays.",
      },
    ],
  },
  {
    id: "admin",
    title: "Admin",
    intro: "House tools. PIN 23. Unlock only lasts while this page is open.",
    items: [
      {
        name: "People",
        where: "Admin → People",
        who: "admin",
        blurb: "Add names and one-digit codes, make house admins, unlock locked accounts, edit allergies, and tag how each person likes to eat. Each person also gets a taste sketch from their Vote likes and passes. Shows who is logged in now.",
      },
      {
        name: "Eating style",
        where: "Admin → People, Who's eating",
        who: "everyone",
        quiet: true,
        blurb: "Athlete (lean, meat, eggs, yogurt — sugar is fine because they move) or Taste first (flavor, not tracking weight or health). Anyone can set their own on Who's eating. Admins can set anyone's. Optional note. We sort Available and Try next toward the people who are eating. We do not hide dishes for style.",
      },
      {
        name: "Taste from votes",
        where: "Admin → People",
        who: "admin",
        quiet: true,
        blurb: "Under each person, a short sketch from their Vote likes and passes — cuisines, proteins, foods they skip, drinks, desserts. Cooked star ratings count too (4–5 like, 1–2 pass). It updates as they swipe. Not a medical profile.",
      },
      {
        name: "Wi-Fi QR",
        where: "Admin → People",
        who: "admin",
        blurb: "Share the house LAN address (192.168…). Kids on Wi-Fi use this. Docker 172 addresses never go in the QR.",
      },
      {
        name: "Away on Tailscale",
        where: "Admin → People",
        who: "admin",
        quiet: true,
        blurb: "When Tailscale Serve is up, a second QR lets phones on the tailnet open the app off the house Wi-Fi. Not a public Funnel.",
      },
      {
        name: "Home supplies",
        where: "Admin → Home",
        who: "admin",
        blurb: "Household restocks, not groceries: filters, paper goods, and anything you add. Need / Got it, notes, and months + last-changed for filters.",
      },
      {
        name: "Receipts and orders",
        where: "Admin → Receipts",
        who: "admin",
        blurb: "Photo a receipt or paste Target, Walmart, or DoorDash order text. Saves prices for Shopping estimates. Add to my pantry splits cold food onto Fridge and shelf food onto Pantry without a new fridge photo. DoorDash skips tip and fees. We do not log into those sites.",
      },
      {
        name: "Meal photo check",
        where: "Admin → Meal",
        who: "admin",
        blurb: "Photo a plate, pick who it is for, and Child / Teen / Adult. The house reads the photo and estimates calories, protein, carbs, fat, fiber, sugar, sodium, and cholesterol. It uses that person's allergies and eating style: athletes can have more sugar and we look for protein; taste-first skips the calorie and sugar nags. Estimate only — not medical advice. The photo is not saved.",
      },
      {
        name: "Missing photos",
        where: "Admin → Missing Photos",
        who: "admin",
        blurb: "Find recipe, dessert, and sauce cards still missing a picture and fill them from public sources. Sauce photos that do not match the name are cleared and looked up again.",
      },
      {
        name: "Review suggestions",
        where: "Admin → Suggestions",
        who: "admin",
        blurb: "See cooks, YouTube channels, Instagram pages, and recipes people asked for. Add pulls a public catalog match. Skip leaves it out. We do not scrape YouTube or Instagram.",
      },
      {
        name: "Sources",
        where: "Admin → Sources",
        who: "admin",
        blurb: "Manage cooks and feeds. Same suggest box as Vote. Hide or review imported recipes.",
      },
      {
        name: "Copyright review",
        where: "Admin → Copyright",
        who: "admin",
        quiet: true,
        blurb: "A house heuristic, not legal advice. Flags named cooks, publishers, copied methods, source-page methods, and social links. You can hide a source.",
      },
      {
        name: "Share the house guide",
        where: "Google Drive · CursorFiles",
        who: "admin",
        quiet: true,
        blurb: "When this Guide changes, we make Let-Hannan-Cook-Guide.pdf and put it in the CursorFiles folder on Google Drive so you can share what the house can do today.",
      },
    ],
  },
];

export function featureCounts(groups = HOUSE_FEATURES) {
  const items = groups.flatMap((g) => g.items);
  return {
    total: items.length,
    quiet: items.filter((i) => i.quiet).length,
    admin: items.filter((i) => i.who === "admin").length,
  };
}

export function filterFeatureGroups(query: string, mode: "all" | "quiet" | "admin", groups = HOUSE_FEATURES): FeatureGroup[] {
  const needle = query.trim().toLowerCase();
  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        if (mode === "quiet" && !item.quiet) return false;
        if (mode === "admin" && item.who !== "admin") return false;
        if (!needle) return true;
        const hay = `${item.name} ${item.where} ${item.blurb} ${group.title}`.toLowerCase();
        return hay.includes(needle);
      }),
    }))
    .filter((group) => group.items.length > 0);
}
