export const SUGGEST_KINDS = [
  { id: "youtube", name: "YouTube", hint: "Channel name, @handle, or channel link" },
  { id: "cook", name: "Chef by name", hint: "Chef name" },
  { id: "instagram", name: "Instagram", hint: "Page name, @handle, or profile link" },
  { id: "recipe", name: "By recipe name", hint: "Recipe name" },
] as const;

export type SuggestKind = (typeof SUGGEST_KINDS)[number]["id"];

const KIND_IDS = new Set<string>(SUGGEST_KINDS.map((row) => row.id));

export function asSuggestKind(raw: string): SuggestKind | "" {
  return KIND_IDS.has(raw) ? (raw as SuggestKind) : "";
}

export function tidySuggestName(raw: string) {
  return raw.trim().replace(/\s+/g, " ").slice(0, 120);
}

export function suggestKindLabel(kind: string) {
  return SUGGEST_KINDS.find((row) => row.id === kind)?.name || kind;
}
