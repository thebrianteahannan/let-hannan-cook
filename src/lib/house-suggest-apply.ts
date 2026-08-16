import { addPublicMeal, suggestCookSource } from "@/lib/feeds";
import { getOpenSuggestion, setSuggestionStatus } from "@/lib/house-suggest-store";
import { findMeal } from "@/lib/providers/themealdb";

function fail(message: string, status: number) {
  const err = new Error(message);
  (err as Error & { status: number }).status = status;
  return err;
}

export async function applyHouseSuggestion(id: number) {
  const row = getOpenSuggestion(id);
  if (!row) throw fail("Suggestion not found", 404);
  if (row.kind === "recipe") {
    const meal = await findMeal(row.name);
    if (!meal) {
      throw fail("No public catalog recipe by that name. Add it on Sources if you still want it, then skip this ping.", 404);
    }
    const result = addPublicMeal(meal, "House", false);
    const suggestions = setSuggestionStatus(id, "added");
    return {
      suggestions,
      note: result.added ? `Added ${meal.title}.` : `The house already has ${meal.title}.`,
    };
  }
  const result = await suggestCookSource(row.url || row.name, row.guestId);
  return { suggestions: setSuggestionStatus(id, "added"), note: result.note };
}
