import { redirect } from "next/navigation";

export default async function BoardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const q = await searchParams;
  const params = new URLSearchParams({ view: "board" });
  const kind = typeof q.kind === "string" ? q.kind : "";
  const mode = typeof q.mode === "string" ? q.mode : "";
  if (kind) params.set("kind", kind);
  if (mode) params.set("mode", mode);
  redirect(`/deck?${params.toString()}`);
}
