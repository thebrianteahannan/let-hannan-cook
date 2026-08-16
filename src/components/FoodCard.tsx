"use client";

import { RecipePhoto } from "@/components/RecipePhoto";
import { mealdbImageGuesses } from "@/lib/food-image-urls";
import type { FoodItem } from "@/lib/types";

const aisleLook: Record<string, string> = {
  produce: "mediterranean",
  dairy: "french",
  meat: "american",
  pantry: "italian",
  spices: "indian",
  chips: "american",
  crackers: "american",
  cookies: "french",
  candy: "other",
  chocolate: "french",
  "ice cream": "other",
  soda: "american",
  juice: "mediterranean",
  coffee: "french",
  tea: "indian",
  milk: "french",
  pastry: "french",
  cake: "french",
  pie: "american",
  frozen: "other",
  pudding: "french",
  hot: "mexican",
  condiment: "american",
  salsa: "mexican",
  pasta: "italian",
  asian: "asian",
  dressing: "american",
  gravy: "american",
  other: "other",
};

export function FoodCard({
  food,
  prompt = "Do you like this in a meal?",
  resolveUrl,
}: {
  food: FoodItem;
  prompt?: string;
  resolveUrl?: string;
}) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-rule bg-card">
      <div className="food-drag relative h-[70%] shrink-0 cursor-grab active:cursor-grabbing">
        <RecipePhoto
          title={food.name}
          cuisine={aisleLook[food.aisle] || (food.aisle === "cuisine" ? food.name : "other")}
          imageUrl={food.imageUrl}
          fallbackUrls={
            resolveUrl && !resolveUrl.includes("/foods/")
              ? []
              : mealdbImageGuesses(food.name).filter((url) => url !== food.imageUrl)
          }
          resolve
          resolveUrl={resolveUrl}
        />
      </div>
      <div className="flex flex-1 flex-col justify-center px-5 py-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">{food.aisle}</p>
        <p className="font-serif text-3xl capitalize">{food.name}</p>
        <p className="mt-2 text-muted">{prompt}</p>
      </div>
    </article>
  );
}
