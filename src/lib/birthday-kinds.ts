export type BirthdayKind = "recipe" | "dessert" | "drink" | "snack";

export const BIRTHDAY_KINDS: { id: BirthdayKind; label: string }[] = [
  { id: "recipe", label: "Meals" },
  { id: "dessert", label: "Desserts" },
  { id: "drink", label: "Drinks" },
  { id: "snack", label: "Snacks" },
];

export type BirthdayItem = {
  kind: BirthdayKind;
  itemId: number;
  title: string;
  category: string;
  imageUrl: string;
};

export type BirthdayPerson = {
  guestId: number;
  displayName: string;
  birthdayMmdd: string;
  daysUntil: number | null;
  items: BirthdayItem[];
};
