"use client";

import { useEffect, useRef, useState } from "react";

type Hit = { name: string; inPantry: boolean; where?: "pantry" | "spices" | "garden"; note?: string; owner?: string; bringFrom?: string };
type Result = {
  query: string;
  found: boolean;
  matches: Hit[];
  related: Hit[];
  substitutes: Hit[];
  bring?: { name: string; from: string }[];
  hasSnapshot?: boolean;
  spiceCount?: number;
};

function whereLabel(hit: Hit) {
  if (hit.inPantry && hit.owner) return hit.owner;
  if (hit.bringFrom) return `${hit.bringFrom} can bring`;
  if (hit.where === "spices") return "spices";
  if (hit.where === "garden") return "garden";
  if (hit.inPantry) return "in pantry";
  return "not in pantry";
}

function HitList({ rows }: { rows: Hit[] }) {
  return (
    <ul className="mt-1 space-y-1">
      {rows.map((row) => (
        <li key={row.name} className="flex items-baseline justify-between gap-2 text-sm">
          <span className="capitalize">
            {row.name}
            {row.note ? <span className="text-muted"> — {row.note}</span> : null}
          </span>
          <span className={`shrink-0 text-xs ${row.inPantry ? "text-olive" : "text-muted"}`}>{whereLabel(row)}</span>
        </li>
      ))}
    </ul>
  );
}

export function PantryLookup({ onClose }: { onClose?: () => void }) {
  const [q, setQ] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const needle = q.trim();
    if (!needle) {
      setResult(null);
      setError("");
      return;
    }
    const t = window.setTimeout(() => {
      void fetch(`/api/pantry/search?q=${encodeURIComponent(needle)}`)
        .then(async (res) => {
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Could not search the pantry");
          setResult(data);
          setError("");
        })
        .catch((err) => setError(err instanceof Error ? err.message : "Could not search the pantry"));
    }, 180);
    return () => window.clearTimeout(t);
  }, [q]);

  return (
    <section className="mt-4 rounded-xl border border-rule bg-card p-3">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor="pantry-lookup" className="text-xs font-semibold uppercase tracking-wide text-olive">
          Do I have…
        </label>
        {onClose ? (
          <button type="button" onClick={onClose} aria-label="Close pantry search" className="grid h-8 w-8 place-items-center rounded-lg text-muted">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        ) : null}
      </div>
      <input
        id="pantry-lookup"
        ref={inputRef}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="garlic, butter, eggs…"
        autoComplete="off"
        type="search"
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose?.();
        }}
        className="mt-2 h-11 w-full rounded-xl border border-rule bg-cream px-3 text-sm"
      />
      {error ? <p className="mt-2 text-xs text-pass">{error}</p> : null}
      {result?.query ? (
        <div className="mt-3">
          {result.found ? (
            <p className="font-semibold text-olive">Yes — you have {result.query}.</p>
          ) : result.bring?.length ? (
            <p className="font-semibold">
              No {result.query} in this mix. {result.bring.map((hint) => hint.from).join(", ")} can bring it.
            </p>
          ) : (
            <p className="font-semibold">No {result.query} in this pantry.</p>
          )}
          {!result.hasSnapshot ? (
            <p className="mt-1 text-xs text-muted">
              {result.spiceCount ? "No food snapshot yet — this is the spice rack." : "Save a pantry snapshot to check food, not just spices."}
            </p>
          ) : null}
          {result.matches.length ? <HitList rows={result.matches} /> : null}
          {result.related.length ? (
            <div className="mt-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Similar</p>
              <HitList rows={result.related} />
            </div>
          ) : null}
          {result.substitutes.length ? (
            <div className="mt-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                {result.found ? "If you run out" : "Try instead"}
              </p>
              <HitList rows={result.substitutes} />
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
