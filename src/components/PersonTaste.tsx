import type { TasteProfile } from "@/lib/taste-profile";

export function PersonTaste({ taste, mine = false }: { taste: TasteProfile; mine?: boolean }) {
  if (!taste.votes) {
    return <p className="mt-2 text-xs text-muted">No votes yet — swipe on Vote and this fills in.</p>;
  }
  if (!taste.likes.length && !taste.skips.length) {
    return <p className="mt-2 text-xs text-muted">{taste.line || (mine ? "Not enough votes yet to sketch how you eat." : "Not enough votes yet to sketch how they eat.")}</p>;
  }
  return (
    <div className="mt-2 rounded-xl border border-rule bg-cream px-3 py-2">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-olive">{mine ? "From your votes" : "From their votes"}</p>
      <p className="mt-1 text-sm">{taste.line}</p>
      {taste.likes.length ? (
        <p className="mt-1 text-xs text-muted">
          <span className="font-semibold text-ink">Likes</span> {taste.likes.join(" · ")}
        </p>
      ) : null}
      {taste.skips.length ? (
        <p className="mt-0.5 text-xs text-muted">
          <span className="font-semibold text-ink">Remember</span> {mine ? "you often pass" : "they often pass"} {taste.skips.join(" · ")}
        </p>
      ) : null}
      <p className="mt-1 text-[11px] text-muted">{taste.votes} votes</p>
    </div>
  );
}
