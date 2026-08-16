export function tidyRequestTitle(raw: string) {
  return raw.trim().replace(/\s+/g, " ").slice(0, 120);
}

export function requestLabel(title: string, hasImage: boolean) {
  const name = tidyRequestTitle(title);
  if (name) return name;
  if (hasImage) return "Suggest this recipe";
  return "";
}
