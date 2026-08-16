export const DESSERT_CATEGORIES = ["All", "cake", "cookies", "pie", "frozen", "pudding", "pastry", "other"];

function cat(category: string, names: string[]) {
  return names.map((name) => ({ name, category }));
}

export const DESSERTS: { name: string; category: string }[] = [
  ...cat("cake", [
    "chocolate cake", "vanilla cake", "birthday cake", "red velvet cake", "carrot cake", "lemon cake",
    "pound cake", "bundt cake", "angel food cake", "sponge cake", "coffee cake", "crumb cake",
    "German chocolate cake", "black forest cake", "tres leches", "funfetti cake", "coconut cake",
    "pineapple upside-down cake", "cheesecake", "New York cheesecake", "strawberry cheesecake",
    "chocolate cheesecake", "basque cheesecake", "tiramisu", "opera cake", "lamington",
    "hummingbird cake", "banana cake", "apple cake", "dump cake", "sheet cake", "cupcakes",
    "chocolate cupcakes", "vanilla cupcakes", "red velvet cupcakes", "whoopie pies", "cake pops",
    "ice cream cake", "Boston cream pie", "tres leches cake", "milk cake", "molten lava cake",
    "flourless chocolate cake", "olive oil cake", "matcha cake", "strawberry shortcake cake",
  ]),
  ...cat("cookies", [
    "chocolate chip cookies", "oatmeal raisin cookies", "peanut butter cookies", "sugar cookies",
    "snickerdoodles", "ginger snaps", "shortbread", "biscotti", "macarons", "macaroons",
    "thumbprint cookies", "linzer cookies", "molasses cookies", "white chocolate macadamia cookies",
    "double chocolate cookies", "brookies", "cookie cake", "fortune cookies", "almond cookies",
    "lemon cookies", "crinkle cookies", "Mexican wedding cookies", "Russian tea cakes",
    "madeleines", "ladyfingers", "stroopwafels", "speculoos", "Biscoff cookies", "Oreos",
    "Chips Ahoy", "Nutter Butter", "Girl Scout Thin Mints", "Samoas", "Tagalongs",
    "chocolate crinkles", "peanut butter blossoms", "kitchen sink cookies", "rainbow cookies",
  ]),
  ...cat("pie", [
    "apple pie", "cherry pie", "pumpkin pie", "pecan pie", "key lime pie", "lemon meringue pie",
    "banana cream pie", "coconut cream pie", "chocolate cream pie", "blueberry pie", "peach pie",
    "strawberry pie", "rhubarb pie", "apple crumble", "apple crisp", "peach cobbler", "berry cobbler",
    "chess pie", "buttermilk pie", "sweet potato pie", "Mississippi mud pie",
    "French silk pie", "grasshopper pie", "shoofly pie", "mincemeat pie", "galette", "apple galette",
    "tart", "fruit tart", "chocolate tart", "lemon tart", "Nanaimo bar pie",
    "hand pie", "apple turnover", "cherry turnover", "pie a la mode", "banoffee pie",
  ]),
  ...cat("frozen", [
    "vanilla ice cream", "chocolate ice cream", "strawberry ice cream", "cookies and cream ice cream",
    "mint chocolate chip", "butter pecan ice cream", "rocky road", "neapolitan ice cream",
    "coffee ice cream", "pistachio ice cream", "cookie dough ice cream", "Moose Tracks",
    "soft serve", "ice cream cone", "sundae", "hot fudge sundae", "banana split", "milkshake dessert",
    "gelato", "sorbet", "lemon sorbet", "mango sorbet", "sherbet", "frozen yogurt", "froyo",
    "ice cream sandwich", "ice cream bar", "Magnum bar", "Klondike bar", "Drumstick", "Choco Taco",
    "popsicle", "ice pop", "mochi ice cream", "affogato dessert", "baked Alaska",
    "fried ice cream", "nice cream", "halo-halo", "kulfi", "tartufo", "semifreddo",
    "ice cream cake roll", "McFlurry", "Blizzard", "concrete mixer",
  ]),
  ...cat("pudding", [
    "chocolate pudding", "vanilla pudding", "banana pudding", "rice pudding", "bread pudding",
    "tapioca pudding", "butterscotch pudding", "flan", "creme brulee", "creme caramel", "panna cotta",
    "custard", "pastry cream", "budino", "sticky toffee pudding", "spotted dick", "trifle",
    "fruit trifle", "chocolate mousse", "white chocolate mousse", "pavlova", "fool", "berry fool",
    "posset", "lemon posset", "kheer", "payasam", "mochi", "warabi mochi", "annin tofu",
    "mango pudding", "coconut pudding", "chia pudding", "overnight chia", "Jell-O", "gelatin dessert",
    "ambrosia salad", "watergate salad", "chocolate souffle", "vanilla souffle",
  ]),
  ...cat("pastry", [
    "croissant dessert", "pain au chocolat", "danish", "cinnamon roll", "sticky bun", "pecan roll",
    "eclair", "cream puff", "profiterole", "choux", "mille-feuille", "napoleon", "baklava",
    "cannoli", "sfogliatella", "beignet", "churro", "churros with chocolate", "donut", "glazed donut",
    "chocolate donut", "Boston cream donut", "jelly donut", "cronut", "bear claw", "apple fritter",
    "kolache", "strudel", "apple strudel", "palmier", "koign-amann", "kouign-amann", "brioche",
    "cinnamon bun", "Iced cinnamon roll", "pop tart", "toaster pastry", "turnover pastry",
    "scone with jam", "cream scone", "eclair chocolate", "religieuse", "saint honore",
  ]),
  ...cat("other", [
    "brownie", "blondie", "fudge", "chocolate fudge", "peanut butter fudge", "s'mores",
    "chocolate covered strawberries", "fruit salad dessert", "baked apples", "poached pears",
    "grilled pineapple", "banana foster", "bananas Foster", "crepes dessert", "Nutella crepes",
    "waffles dessert", "funnel cake", "fried dough", "zeppole", "sopapillas", "gulab jamun",
    "rasmalai", "jalebi", "kulfi bar", "mochi dessert", "dango", "taiyaki", "castella",
    "tres leches cup", "parfait", "yogurt parfait dessert", "acai bowl dessert", "chocolate fondue",
    "s'mores dip", "cookie skillet", "pizookie", "lava cookie", "Nanaimo bars", "lemon bars",
    "seven layer bars", "magic bars", "rice krispie treats", "scotcheroos", "peanut butter bars",
    "date squares", "fig newtons dessert", "halva", "lokum", "Turkish delight", "marzipan",
    "candied pecans", "chocolate truffles", "bonbons", "petit fours",
  ]),
];
