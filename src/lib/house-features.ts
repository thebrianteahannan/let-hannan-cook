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
        name: "Sign in with your code",
        where: "Join",
        who: "everyone",
        blurb: "The join screen is a kitchen HUD with dishes and ingredients drifting around. Pick your name and enter the code from Admin → People. The code box is focused so you can type right away. It signs you in when the last digit is in. One-digit codes stay visible. Codes longer than one digit stay hidden like a password. House admins without a personal code use the house PIN (23). After sign-in you land on Menu. New Menu+ dishes wait on Interested until someone moves them to On the menu.",
      },
      {
        name: "House menu",
        where: "Top-left icon",
        who: "everyone",
        quiet: true,
        blurb: "The three-line button opens Like // Pass, Leaderboards, My Food, Ideas, Menu, Shopping, Recipes, Cooked, and Suggestions. Tap a page, the dimmed area, or the X to close it. Your name sits on the person button in the top right. Admin stays as the gear next to it.",
      },
      {
        name: "Log out",
        where: "House menu",
        who: "everyone",
        quiet: true,
        blurb: "Your name on the person button in the top right opens your profile. Log out is at the bottom of the house menu.",
      },
      {
        name: "Admin PIN every visit",
        where: "Top-right icon",
        who: "admin",
        blurb: "The gear at the top right opens Admin. It always asks for the PIN, even if you are already a house admin. The PIN box is focused so you can type right away. It unlocks when the last digit is in. Unlock lasts only while you stay on Admin.",
      },
    ],
  },
  {
    id: "vote",
    title: "Like // Pass",
    intro: "Like // Pass opens the next cards right away — the rest of the deck fills in as you go. On a computer the All / Ideas / Menu / Cooked pills sit in the top bar and the card fills the space under the menu. Leaderboards is its own page in the house menu.",
    items: [
      {
        name: "Seven decks",
        where: "Like // Pass",
        who: "everyone",
        blurb: "Recipes, foods, snacks, cuisines, drinks, desserts, and sauces. Each deck has its own like/pass history. Swipe the card left or right, or tap Pass / Like. Scroll the recipe without voting. The page loads a short stack of cards first so it stays snappy, then tops up as you vote.",
      },
      {
        name: "Filters on a deck",
        where: "Like // Pass",
        who: "everyone",
        quiet: true,
        blurb: "Recipes filter by cook/source. Foods filter by aisle. Snacks, drinks, desserts, and sauces filter by category.",
      },
      {
        name: "Undo a vote",
        where: "Like // Pass",
        who: "everyone",
        quiet: true,
        blurb: "Undo the last swipe if you tapped the wrong way.",
      },
      {
        name: "Suggest a cook",
        where: "Like // Pass · Admin → Sources",
        who: "everyone",
        quiet: true,
        blurb: "Type a cook or dish (Gordon Ramsay, Julia Child). Recipes and photos come from TheMealDB and Wikipedia — not Instagram or YouTube scrapes.",
      },
      {
        name: "Put a list up for a vote",
        where: "Like // Pass · All / Ideas / Menu / Cooked",
        who: "everyone",
        blurb: "Anyone can switch the house to vote on Ideas, Menu, or Cooked. That deck is only those recipes. Likes and passes stay separate from the big catalog, so you can see how people feel about tonight's options or old favorites. Leaderboards can show that vote too.",
      },
    ],
  },
  {
    id: "boards",
    title: "Leaderboards",
    intro: "Its own page in the house menu, next to Like // Pass.",
    items: [
      {
        name: "Most and least liked",
        where: "Leaderboards → Recipes, Foods, Snacks, Cuisine, Drinks, Desserts, Sauces",
        who: "everyone",
        blurb: "Seven deck tabs stay on the page. Under Recipes, All / Ideas / Menu / Cooked picks which recipe vote to show. Most liked and Least liked sort the list. A tab with no votes still stays, with a note to like or pass on that deck. See who liked and who passed each card.",
      },
    ],
  },
  {
    id: "pantry",
    title: "My Food",
    intro: "What is in the house right now — fridge, pantry shelves, spices, and the garden. The last lists on this phone show immediately, then the live lists replace them. Pantry is still the shelves tab.",
    items: [
      {
        name: "Photo the fridge, shelves, spices, or garden",
        where: "My Food → Fridge, Pantry, Spices, Garden",
        who: "everyone",
        quiet: true,
        blurb: "An empty Fridge, Pantry, Spices, or Garden tab shows the add panel. The plus adds another snapshot when that list already has one. Identify reads the photo and saves the snapshot. A fridge, pantry, or spice snapshot can keep up to 100 items. Saving stays on that tab — pantry does not open spices, and spices do not open garden. Each save keeps the photos with that snapshot. Ideas still uses all four lists as your items.",
      },
      {
        name: "Fridge and pantry lists",
        where: "My Food → Fridge, Pantry",
        who: "everyone",
        quiet: true,
        blurb: "My Items is split: Fridge for cold food, Pantry for shelves. Recipe matching treats both as what you have. Coming back to My Food shows the last lists right away.",
      },
      {
        name: "Spices and garden",
        where: "My Food",
        who: "everyone",
        quiet: true,
        blurb: "Same add process as fridge and pantry: photograph, identify, auto-save. Garden identify keeps only plants it can see — it does not invent a produce catalog. Type a name if the photo misses one. They count when matching recipes.",
      },
      {
        name: "Family food",
        where: "My Food · holding-hands icon, Ideas · holding-hands icon, Cooked · holding-hands icon, Recipes · Ready · holding-hands icon",
        who: "everyone",
        quiet: true,
        blurb: "Each person starts on Just mine — only their food. Pick Together when you are at this house to use food from everyone who's here. The people-holding-hands icon stays olive while Together is on, even if the Family panel is closed. Tap it to open or hide Just mine / Together. Switching to Just mine hides the others right away. On Ideas, switching Just mine or Together clears the last list and shows a wait while the new match runs. On Recipes · Ready, Together rematches with everyone's food and lists ready and close dishes together. Together on My Food shows a short wait so the last kitchen's food is not left on screen. House leftovers stay with the first house admin, not a visiting guest.",
      },
      {
        name: "Do I have this?",
        where: "My Food search",
        who: "everyone",
        quiet: true,
        blurb: "Look up an ingredient. Shows fridge, pantry, spices, garden, substitutes, and who can bring it from someone else in the family.",
      },
      {
        name: "Freshness reminder",
        where: "My Food, Ideas",
        who: "everyone",
        quiet: true,
        blurb: "Fridge photos older than about three days get a stale notice on Ideas, and on My Food if a fridge snapshot already exists. Photograph the fridge opens the fridge camera. An empty Fridge tab shows the add panel instead of a banner at the top. Dry pantry snapshots do not use that timer.",
      },
      {
        name: "Add from a photo or receipt",
        where: "My Food lists",
        who: "everyone",
        quiet: true,
        blurb: "When a Fridge or Pantry tab already has a snapshot, Add from a photo or receipt sits under the list. Photograph opens that camera. A receipt or pasted Target, Walmart, or DoorDash order lists items; cold foods join Fridge, shelf foods join Pantry, spices go to My Spices. Under Spices or Garden, Add from a photo opens that camera.",
      },
      {
        name: "Zoom a snapshot photo",
        where: "My Food lists",
        who: "everyone",
        quiet: true,
        blurb: "Tap any fridge, pantry, spice, or garden photo to see it larger. Close or press Escape.",
      },
    ],
  },
  {
    id: "available",
    title: "Ideas",
    intro: "Just mine matches your food. Together keeps your recipes and adds dishes pairing unlocks — ready or close — that nobody here could make from only their own kitchen. It does not add the other kitchen's list. Coming back to Ideas shows the last lists right away. Switching Just mine or Together clears that list and shows a wait while the new match runs.",
    items: [
      {
        name: "Recipes, desserts, or sauces",
        where: "Ideas",
        who: "everyone",
        blurb: "Matches fridge, pantry shelves, spices, and garden. Together keeps your recipes and adds dishes pairing makes ready or closer — ones nobody who's here could make from just their own food. It does not show the other person's solo list. Just mine does not name other people or suggest they bring an item. Tap a dish to read it, see missing items, and cost. Coming back to Ideas, or switching Recipes, Desserts, and Sauces, shows the last lists right away. Switching Just mine or Together clears the cards and shows a wait while matching.",
      },
      {
        name: "Who's eating",
        where: "Ideas, Menu · people icon",
        who: "everyone",
        quiet: true,
        blurb: "On Ideas and Menu, Who's eating and how you like to eat stay behind the people icon in the top right. Turn people on or off for tonight. Just mine only uses your style and allergies — it does not mention anyone else or offer their food. Together uses everyone marked as eating. Eating styles bump matching dishes up on Ideas — they do not hide the rest.",
      },
      {
        name: "Menu+",
        where: "Ideas, Recipes, Cooked",
        who: "admin",
        blurb: "Only a house admin can tap Menu+. It adds the dish to Interested, not On the menu. The button says Menu+, then Menu ✓. Move it to On the menu on the Menu page when you will make it. Everyone can still open the Menu list.",
      },
    ],
  },
  {
    id: "cooking",
    title: "Menu",
    intro: "Interested is the holding list. On the menu is what you will make. Just mine is dishes you added. Together adds dishes from everyone who's here. The last Menu on this phone shows immediately, then the live list replaces it.",
    items: [
      {
        name: "Tonight's list",
        where: "Menu",
        who: "everyone",
        blurb: "This is the first page after you sign in. Menu+ from Ideas, Recipes, or Cooked lands on Interested. A house admin moves a dish to On the menu when the house will make it, and can move it back. Just mine keeps your dishes. Together shows the family's too. Who's eating still hides unsafe dishes. If you like On the menu, you are done. If not, Ideas and Recipes are next door.",
      },
      {
        name: "Family menu",
        where: "Menu · holding-hands icon",
        who: "everyone",
        quiet: true,
        blurb: "Same Family choices as My Food, behind the people-holding-hands icon in the top right. The icon stays olive while Together is on. Each person starts on Just mine. Pick Together to see Menu dishes from everyone who's here. Just mine cards show how much of each dish you have. Together cards add each other person, then the combined percent.",
      },
      {
        name: "This week's nights",
        where: "Menu · calendar and Mon–Sun chips",
        who: "everyone",
        quiet: true,
        blurb: "Tap Today–Sun chips on On the menu to put a dish on that night. Tap again to clear. Interested has no night chips. The top-right calendar is one line: today plus the next 7 days. Earlier days stay behind Earlier days. Anyone signed in can set the night.",
      },
      {
        name: "This week's spend",
        where: "Menu",
        who: "everyone",
        quiet: true,
        blurb: "If a weekly budget is set, Menu adds up the shop estimate for dishes dated today plus the next 7 days — shared ingredients count once. It says if you are over or under. When over, it suggests cheaper recipes to switch in. A house admin can make the switch.",
      },
      {
        name: "Shopping follows this list",
        where: "Shopping",
        who: "everyone",
        quiet: true,
        blurb: "Needed ingredients for On the menu recipes show up on Shopping automatically. Interested dishes do not. Ingredients you Skip on a recipe stay off this list.",
      },
    ],
  },
  {
    id: "shopping",
    title: "Shopping",
    intro: "What to buy for On the menu, plus optional extras. The last list on this phone shows immediately, then the live list replaces it.",
    items: [
      {
        name: "Check off at the store",
        where: "Shopping",
        who: "everyone",
        blurb: "Anyone signed in can tick items as they go. Grouped by aisle. Coming back to Shopping shows the last list right away.",
      },
      {
        name: "Add extras",
        where: "Shopping",
        who: "admin",
        blurb: "Only house admins can add extra items or delete those extras. Guests still check things off.",
      },
      {
        name: "Five-store estimates",
        where: "Shopping · $ icon",
        who: "everyone",
        quiet: true,
        blurb: "A dollar-sign button next to the title opens ballpark totals for Aldi, Walmart, Target, Winn Dixie, and Publix. Starts collapsed. Uses receipt prices when you have them, then a house scale. Nothing is scraped from a store site.",
      },
    ],
  },
  {
    id: "recipes",
    title: "Recipes",
    intro: "The full house catalog — dishes, desserts, or sauces, then group by cuisine, protein, time, ready, or cost. Open a category, then a full readout. Search sits behind the magnifying glass. The last catalog on this phone shows immediately, then the live list replaces it.",
    items: [
      {
        name: "Search and categories",
        where: "Recipes",
        who: "everyone",
        blurb: "Pick Dishes, Desserts, or Sauces, then Cuisine, Protein, Time, Ready, or Cost. The cards under that grouping are the categories. Ready has the holding-hands Family icon. Together rematches with food from everyone who's here and lists ready and close dishes in one list. The magnifying glass opens search by name. Cakes, pies, cookies, tarts, and other dessert names sit on Desserts, not Dishes. Open a card for ingredients with prices, method, pantry match, and cost. Coming back to Recipes, or switching those tabs, shows the last catalog right away.",
      },
      {
        name: "Request a recipe",
        where: "Recipes",
        who: "everyone",
        quiet: true,
        blurb: "The plus icon next to search opens Request a recipe, Request a dessert, or Request a sauce. Type a name if it is not in the house yet. It waits on Suggestions for an admin to add or skip.",
      },
      {
        name: "Suggest this recipe",
        where: "Recipes",
        who: "admin",
        quiet: true,
        blurb: "After you open the plus icon, house admins can upload a photo of a dish or card as a Suggest this recipe ping. It joins the Suggestions list.",
      },
      {
        name: "Back keeps your place",
        where: "Recipes, Cooked, Ideas, Menu",
        who: "everyone",
        quiet: true,
        blurb: "Open a recipe and Back returns to the same list, search, and scroll spot. The list stays put instead of reloading.",
      },
      {
        name: "Cook along",
        where: "Any recipe readout",
        who: "everyone",
        quiet: true,
        blurb: "Cook this now walks the method like karaoke: gather, prep, do, wait. Voice on/off, pause, and it remembers if you leave the screen. Overview reads the whole method without waiting on the clocks, so you can hear the shape first. Voice uses Ava, a neural English voice, when the house can reach it, and falls back to a smoother voice on the phone. It reads measures the way you'd say them — tablespoons, degrees, halves — not the abbreviations on the card.",
      },
      {
        name: "Ingredient prices and skip",
        where: "Any recipe readout",
        who: "everyone",
        quiet: true,
        blurb: "Each ingredient shows its estimated price so you can see what makes a dish expensive. Skip means do not buy it — when you tap Menu+ it stays off Shopping. Totals drop when you skip. Receipt prices when you have them, otherwise a house grocery estimate.",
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
        blurb: "Adds it to your Cooked archive. You can type a last cooked date or leave the one it fills in when you tap Cooked. House admins can also tap Menu+ from here.",
      },
      {
        name: "Save a version",
        where: "Any recipe readout",
        who: "admin",
        blurb: "Copy a recipe and change only what is different — another French onion soup, a note like no wine or crockpot. The original stays put. Copies stay off the Like // Pass All deck so you are not swiping the same soup five times.",
      },
    ],
  },
  {
    id: "cooked",
    title: "Cooked",
    intro: "What we have already made, with ranks and stars. The last Cooked list on this phone shows immediately, then the live list replaces it.",
    items: [
      {
        name: "Your archive and the house",
        where: "Cooked",
        who: "everyone",
        blurb: "Add from the catalog, drag to reorder your rank, and open a dish to cook it again. If search does not have what you cooked, suggest that dish from the same box. An admin reviews it. Coming back to Cooked shows the last archive right away.",
      },
      {
        name: "Versions of a dish",
        where: "Cooked",
        who: "everyone",
        quiet: true,
        blurb: "When you have cooked more than one version of the same dish, they sit in one group. Tap to see each version and the last cooked date.",
      },
      {
        name: "Family cooked",
        where: "Cooked · holding-hands icon",
        who: "everyone",
        quiet: true,
        blurb: "Same Family choices as My Food, behind the people-holding-hands icon in the top right. The icon stays olive while Together is on. Each person starts on Just mine. Pick Together to see everyone who's here.",
      },
      {
        name: "Star ratings",
        where: "Cooked, recipe readout",
        who: "everyone",
        quiet: true,
        blurb: "After it is marked Cooked, each person can give 1–5 stars. The house average shows names (Brian 5 · Vivian 4). Separate from Like // Pass likes.",
      },
      {
        name: "Try next",
        where: "Cooked · sparkle button",
        who: "everyone",
        quiet: true,
        blurb: "Top-right sparkle suggests recipes like ones already on Cooked — same cuisine or protein, shared ingredients, and your stars. Skips dishes that hit who's-eating allergies. Nudges protein-forward plates when an athlete is marked as eating. Uses your cooked list, or the family's list if you have not added any yet.",
      },
    ],
  },
  {
    id: "suggestions",
    title: "Suggestions",
    intro: "Ask the house to add a chef, channel, or recipe. An admin decides what goes in.",
    items: [
      {
        name: "Suggest a source or recipe",
        where: "Suggestions, Cooked search",
        who: "everyone",
        blurb: "Anyone can suggest a YouTube channel, a chef by name, an Instagram page, or one recipe by name — on Suggestions, or from Cooked search when the dish is not in the house. YouTube and Instagram are icons on that page. We do not copy recipes off YouTube or Instagram. An admin reviews the list and chooses what to add from public catalogs.",
      },
    ],
  },
  {
    id: "profile",
    title: "Profile",
    intro: "Your likes, what you added, and birthday — three tabs. Open Profile from your name in the top right.",
    items: [
      {
        name: "Your profile",
        where: "Your name, top right",
        who: "everyone",
        blurb: "Your name sits on the person button in the top right on every page. Tap it for Likes, Added, and Birthday. Birthday used to be its own page; it lives here now.",
      },
      {
        name: "Likes",
        where: "Profile → Likes",
        who: "everyone",
        blurb: "Recipes, foods, snacks, cuisines, drinks, desserts, and sauces you liked on Like // Pass. A short taste sketch sits at the top of this tab.",
      },
      {
        name: "What you added",
        where: "Profile → Added",
        who: "everyone",
        quiet: true,
        blurb: "Recipe requests, suggestions, dishes you marked Cooked, and extras you put on Shopping.",
      },
      {
        name: "Birthday",
        where: "Profile → Birthday",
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
        blurb: "Add names and one-digit codes, make house admins, unlock locked accounts, edit allergies, and tag how each person likes to eat. Each person also gets a taste sketch from their Like // Pass likes and passes. Shows who is logged in now.",
      },
      {
        name: "Eating style",
        where: "Admin → People, Who's eating",
        who: "everyone",
        quiet: true,
        blurb: "Athlete (lean, meat, eggs, yogurt — sugar is fine because they move) or Taste first (flavor, not tracking weight or health). Anyone can set their own on Who's eating. Admins can set anyone's. Optional note. We sort Ideas and Try next toward the people who are eating. We do not hide dishes for style.",
      },
      {
        name: "Taste from votes",
        where: "Admin → People",
        who: "admin",
        quiet: true,
        blurb: "Under each person, a short sketch from their Like // Pass likes and passes — cuisines, proteins, foods they skip, drinks, desserts. Cooked star ratings count too (4–5 like, 1–2 pass). It updates as they swipe. Not a medical profile.",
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
        name: "Mispriced items",
        where: "Admin → Prices",
        who: "admin",
        blurb: "Ingredient estimates of $8 or more, highest first. Usually a unit mix-up or a bad receipt match. Set a house price for what one grocery buy costs. That price wins over the estimate and the receipt match. Clear puts it back on the house rules.",
      },
      {
        name: "Weekly budget",
        where: "Admin → Budget",
        who: "admin",
        blurb: "Set how much the house can spend this week on missing ingredients for dishes on the calendar. 0 or blank hides the bar on Menu.",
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
        blurb: "See chefs, YouTube channels, Instagram pages, and recipes people asked for. Add pulls a public catalog match. Skip leaves it out. We do not scrape YouTube or Instagram.",
      },
      {
        name: "Sources",
        where: "Admin → Sources",
        who: "admin",
        blurb: "Manage cooks and feeds. Same suggest box as Like // Pass. Hide or review imported recipes.",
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
