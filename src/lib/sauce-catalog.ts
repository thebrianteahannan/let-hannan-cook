export const SAUCE_CATEGORIES = ["All", "hot", "condiment", "salsa", "pasta", "asian", "dressing", "gravy", "other"];

function cat(category: string, names: string[]) {
  return names.map((name) => ({ name, category }));
}

export const SAUCES: { name: string; category: string }[] = [
  ...cat("hot", [
    "hot sauce", "Tabasco", "Frank's RedHot", "Cholula", "Sriracha", "Texas Pete", "Crystal hot sauce",
    "Valentina", "Tapatio", "El Yucateco", "Huy Fong Sriracha", "chili garlic sauce", "sambal oelek",
    "gochujang", "chili crisp", "chili oil", "Lao Gan Ma", "harissa", "peri peri", "Nando's peri peri",
    "buffalo sauce", "cayenne hot sauce", "habanero hot sauce", "ghost pepper sauce", "jalapeño hot sauce",
    "green hot sauce", "Mexican hot sauce", "Louisiana hot sauce", "Trinidad sauce", "scotch bonnet sauce",
    "sweet chili sauce", "Thai chili sauce", "Mae Ploy sweet chili", "chili crunch", "Calabrian chili",
  ]),
  ...cat("condiment", [
    "ketchup", "Heinz ketchup", "mustard", "yellow mustard", "Dijon mustard", "spicy brown mustard",
    "honey mustard", "mayo", "Duke's mayo", "Hellmann's mayo", "Kewpie mayo", "relish", "pickle relish",
    "BBQ sauce", "Sweet Baby Ray's", "Kansas City BBQ", "vinegar BBQ", "Alabama white sauce",
    "steak sauce", "A1 sauce", "HP sauce", "Worcestershire", "soy ketchup", "cocktail sauce",
    "tartar sauce", "remoulade", "horseradish sauce", "comeback sauce", "secret sauce", "Big Mac sauce",
    "fry sauce", "boom boom sauce", "chick-fil-a sauce", "honey BBQ", "maple BBQ",
  ]),
  ...cat("salsa", [
    "salsa", "pico de gallo", "salsa verde", "salsa roja", "queso", "queso blanco", "guacamole",
    "guacamole salsa", "mango salsa", "corn salsa", "black bean salsa", "tomatillo salsa",
    "roasted salsa", "chipotle salsa", "taqueria salsa", "enchilada sauce", "red enchilada sauce",
    "green enchilada sauce", "mole", "mole negro", "mole poblano", "adobo sauce", "taco sauce",
    "Pace salsa", "Herdez salsa", "chile con queso",
  ]),
  ...cat("pasta", [
    "marinara", "spaghetti sauce", "tomato sauce", "vodka sauce", "arrabbiata", "puttanesca",
    "Bolognese sauce", "meat sauce", "Alfredo", "Alfredo sauce", "pesto", "basil pesto",
    "sun-dried tomato pesto", "carbonara sauce", "cacio e pepe sauce", "aglio e olio",
    "pomodoro", "Rao's marinara", "Prego", "Ragu", "pink sauce", "rosa sauce", "clam sauce",
    "white clam sauce", "red clam sauce", "brown butter sage", "mushroom cream sauce",
  ]),
  ...cat("asian", [
    "soy sauce", "low sodium soy", "tamari", "coconut aminos", "fish sauce", "oyster sauce",
    "hoisin", "teriyaki", "ponzu", "mirin", "rice vinegar sauce", "sesame sauce",
    "peanut sauce", "satay sauce", "pad thai sauce", "black bean sauce", "plum sauce",
    "duck sauce", "sweet and sour sauce", "kung pao sauce", "general tso sauce", "orange sauce",
    "eel sauce", "unagi sauce", "tonkatsu sauce", "katsu sauce", "okonomiyaki sauce",
    "gochujang sauce", "ssamjang", "doenjang", "miso", "miso sauce", "ginger dressing sauce",
    "yum yum sauce", "white sauce hibachi", "hibachi garlic sauce", "curry sauce", "tikka masala sauce",
    "butter chicken sauce", "coconut curry sauce", "panang sauce", "green curry sauce", "red curry sauce",
  ]),
  ...cat("dressing", [
    "ranch", "Hidden Valley ranch", "blue cheese dressing", "Italian dressing", "Caesar dressing",
    "balsamic vinaigrette", "red wine vinaigrette", "Greek dressing", "thousand island",
    "French dressing", "Russian dressing", "honey mustard dressing", "poppy seed dressing",
    "sesame ginger dressing", "avocado ranch", "cilantro lime dressing", "lemon vinaigrette",
    "olive oil and vinegar", "Catalina dressing", "coleslaw dressing", "creamy Italian",
  ]),
  ...cat("gravy", [
    "brown gravy", "turkey gravy", "sausage gravy", "sawmill gravy", "chicken gravy",
    "beef gravy", "mushroom gravy", "onion gravy", "red eye gravy", "giblet gravy",
    "pepper gravy", "country gravy", "poutine gravy", "pan gravy", "au jus",
    "beef au jus", "French dip jus",
  ]),
  ...cat("other", [
    "aioli", "garlic aioli", "chipotle aioli", "chimichurri", "tzatziki", "tahini",
    "hummus sauce", "garlic sauce", "toum", "zhug", "schug", "chermoula", "romesco",
    "muhammara", "skhug", "nuoc cham", "nam prik", "sambal", "kecap manis",
    "brown sauce", "HP brown sauce", "mint sauce", "cranberry sauce", "apple sauce",
    "cheese sauce", "nacho cheese", "queso dip", "fondue sauce", "hollandaise",
    "bearnaise", "bechamel", "veloute", "demi-glace", "red wine reduction",
    "compound butter sauce", "lemon butter", "garlic butter", "drawn butter",
    "tart cherry sauce", "dessert caramel sauce",
  ]),
];
