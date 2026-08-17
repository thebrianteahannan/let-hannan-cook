export const VOTE_MODES = ["all", "available", "cooking", "cooked"] as const;
export type VoteMode = (typeof VOTE_MODES)[number];
export type RecipeVoteMode = Exclude<VoteMode, "all">;

export const VOTE_MODE_INFO: { id: VoteMode; label: string; blurb: string }[] = [
  { id: "all", label: "All", blurb: "The full house catalog." },
  { id: "available", label: "Ideas", blurb: "What we can make from the pantry." },
  { id: "cooking", label: "Menu", blurb: "What the house put on the menu — not Interested." },
  { id: "cooked", label: "Cooked", blurb: "Dinners already on Cooked." },
];

export function isVoteMode(value: string): value is VoteMode {
  return (VOTE_MODES as readonly string[]).includes(value);
}

export function isRecipeVoteMode(value: string): value is RecipeVoteMode {
  return value === "available" || value === "cooking" || value === "cooked";
}

export function remainingIds(pool: number[], voted: number[]) {
  const skip = new Set(voted);
  return pool.filter((id) => !skip.has(id));
}
