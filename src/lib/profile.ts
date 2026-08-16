import { getDb } from "@/lib/db";
import { listMyLikes, type LikeGroup } from "@/lib/my-votes";
import { listRecipeRequests } from "@/lib/recipe-request-store";
import { type TasteProfile } from "@/lib/taste-profile";
import { tasteForGuest } from "@/lib/taste-profile-store";

export type ProfileAdded = { group: string; title: string };

export type GuestProfile = {
  name: string;
  taste: TasteProfile;
  likes: LikeGroup[];
  added: ProfileAdded[];
};

export function guestProfile(guestId: number, displayName: string): GuestProfile {
  return {
    name: displayName,
    taste: tasteForGuest(guestId),
    likes: listMyLikes(guestId),
    added: listMyAdded(guestId),
  };
}

function listMyAdded(guestId: number): ProfileAdded[] {
  const db = getDb();
  const cooked = db
    .prepare(
      `SELECT r.title
       FROM museum_recipes m
       JOIN recipes r ON r.id = m.recipe_id
       WHERE m.guest_id = ?
       ORDER BY m.created_at DESC
       LIMIT 20`,
    )
    .all(guestId) as { title: string }[];
  const extras = db
    .prepare("SELECT name FROM shopping_extras WHERE added_by = ? ORDER BY created_at DESC LIMIT 12")
    .all(guestId) as { name: string }[];
  const suggestions = db
    .prepare(
      `SELECT name, kind FROM house_suggestions WHERE guest_id = ? AND status != 'skipped' ORDER BY id DESC LIMIT 16`,
    )
    .all(guestId) as { name: string; kind: string }[];
  const requests = listRecipeRequests("all")
    .filter((row) => row.guestId === guestId)
    .slice(0, 16);
  return [
    ...requests.map((row) => ({ group: "Recipe request", title: row.label || row.title })),
    ...suggestions.map((row) => ({ group: "Suggestion", title: row.name })),
    ...cooked.map((row) => ({ group: "Cooked", title: row.title })),
    ...extras.map((row) => ({ group: "Shopping extra", title: row.name })),
  ];
}
