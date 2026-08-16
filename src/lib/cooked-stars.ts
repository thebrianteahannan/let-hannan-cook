export type CookedRater = { name: string; stars: number };

export type CookedStarsInfo = {
  starsAvg: number;
  starsN: number;
  myStars: number;
  raters: CookedRater[];
};

export const emptyCookedStars: CookedStarsInfo = { starsAvg: 0, starsN: 0, myStars: 0, raters: [] };

export function summarizeRatings(
  rows: { guestId: number; name: string; stars: number }[],
  viewerId: number,
): CookedStarsInfo {
  const valid = rows.filter((row) => row.stars >= 1 && row.stars <= 5);
  if (!valid.length) return { ...emptyCookedStars };
  const sum = valid.reduce((n, row) => n + row.stars, 0);
  const mine = valid.find((row) => row.guestId === viewerId);
  return {
    starsAvg: Math.round((sum / valid.length) * 10) / 10,
    starsN: valid.length,
    myStars: mine?.stars || 0,
    raters: valid.map((row) => ({ name: row.name.trim() || "Someone", stars: row.stars })),
  };
}
