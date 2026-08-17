import { redirect } from "next/navigation";
import { VoteDeck } from "@/components/VoteDeck";

export default async function DeckPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const q = await searchParams;
  if (q.view === "board") {
    const params = new URLSearchParams();
    if (typeof q.kind === "string" && q.kind) params.set("kind", q.kind);
    if (typeof q.mode === "string" && q.mode) params.set("mode", q.mode);
    redirect(params.size ? `/board?${params.toString()}` : "/board");
  }
  return (
    <main className="deck-page mx-auto w-full max-w-2xl px-3">
      <VoteDeck />
    </main>
  );
}
