import { Suspense } from "react";
import { LeaderboardPanel } from "@/components/LeaderboardPanel";

export default function BoardPage() {
  return (
    <main className="mx-auto max-w-2xl px-3 pt-3">
      <h1 className="mb-3 font-serif text-4xl">Leaderboards</h1>
      <Suspense fallback={null}>
        <LeaderboardPanel />
      </Suspense>
    </main>
  );
}
