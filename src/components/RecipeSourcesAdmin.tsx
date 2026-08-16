"use client";

import { KeyboardEvent, useEffect, useMemo, useState } from "react";

import { SourceSuggest } from "@/components/SourceSuggest";
import { SOURCE_KINDS, type SourceKind } from "@/lib/source-kinds";

type Source = {
  name: string;
  count: number;
  kind: SourceKind;
  pullable: boolean;
  via: "feed" | "publisher";
  url?: string;
  recipes: { id: number; title: string; cuisine: string }[];
};

function sourceMatches(source: Source, needle: string) {
  if (source.name.toLowerCase().includes(needle)) return true;
  if ((source.url || "").toLowerCase().includes(needle)) return true;
  return source.recipes.some((row) => row.title.toLowerCase().includes(needle) || row.cuisine.toLowerCase().includes(needle));
}

function kindLabel(kind: SourceKind) {
  return SOURCE_KINDS.find((row) => row.id === kind)?.label || kind;
}

export function RecipeSourcesAdmin({
  onClose,
  onChanged,
  embedded = false,
}: {
  onClose?: () => void;
  onChanged?: () => void;
  embedded?: boolean;
}) {
  const [sources, setSources] = useState<Source[] | null>(null);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [open, setOpen] = useState<string>("");
  const [groups, setGroups] = useState(false);
  const [kind, setKind] = useState<SourceKind | "">("");
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(-1);

  async function load() {
    const res = await fetch("/api/cook/feeds");
    if (res.status === 403) {
      setError("Unlock Admin with the house PIN first.");
      setSources([]);
      return;
    }
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not load sources");
    setSources(data.sources || []);
  }

  useEffect(() => {
    void load().catch((err) => setError(err instanceof Error ? err.message : "Could not load sources"));
  }, []);

  async function pull(source: string) {
    setBusy(source);
    setError("");
    setNote("");
    try {
      const res = await fetch("/api/cook/feeds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: source }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not fetch recipes");
      await load();
      onChanged?.();
      setNote(
        data.note ||
          (data.added
            ? `Added ${data.added} ${data.added === 1 ? "recipe" : "recipes"} from ${data.feedName}.`
            : `No new public recipes for ${data.feedName}.`),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not fetch recipes");
    } finally {
      setBusy("");
    }
  }

  async function pullAll() {
    setBusy("*");
    setError("");
    setNote("");
    try {
      const res = await fetch("/api/cook/catalog", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not import the catalog");
      await load();
      onChanged?.();
      setNote(`Added ${data.recipes || 0} recipes and ${data.foods || 0} foods from the public catalog.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not import the catalog");
    } finally {
      setBusy("");
    }
  }

  const needle = query.trim().toLowerCase();
  const suggestions = useMemo(() => {
    if (!sources || !needle) return [];
    return sources
      .filter((source) => sourceMatches(source, needle))
      .sort(
        (a, b) =>
          Number(b.name.toLowerCase().startsWith(needle)) - Number(a.name.toLowerCase().startsWith(needle)) ||
          a.name.localeCompare(b.name),
      )
      .slice(0, 8);
  }, [needle, sources]);

  const visible = useMemo(() => {
    if (!sources) return [];
    if (needle) return sources.filter((source) => sourceMatches(source, needle)).sort((a, b) => a.name.localeCompare(b.name));
    if (groups && kind) return sources.filter((s) => s.kind === kind);
    if (groups) return [];
    return sources.filter((s) => s.via === "feed");
  }, [groups, kind, needle, sources]);

  function pickSource(source: Source) {
    setQuery(source.name);
    setHighlight(-1);
    setGroups(false);
    setKind("");
    setOpen(source.name);
  }

  function onSearchKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" && suggestions.length) {
      e.preventDefault();
      setHighlight((h) => (h + 1) % suggestions.length);
    } else if (e.key === "ArrowUp" && suggestions.length) {
      e.preventDefault();
      setHighlight((h) => (h <= 0 ? suggestions.length - 1 : h - 1));
    } else if (e.key === "Enter" && highlight >= 0 && suggestions[highlight]) {
      e.preventDefault();
      pickSource(suggestions[highlight]);
    } else if (e.key === "Escape") {
      setHighlight(-1);
      if (!query) return;
      setQuery("");
      setOpen("");
    }
  }

  return (
    <div className={embedded ? "" : "mx-auto max-w-lg px-4 pb-10 pt-6"}>
      <div className="flex items-start justify-between gap-3">
        <h2 className={`font-serif leading-tight ${embedded ? "text-2xl" : "text-4xl"}`}>Recipe sources</h2>
        <div className="flex shrink-0 gap-2">
        <button
          type="button"
          onClick={() => {
            if (kind) setKind("");
            else setGroups((on) => !on);
            setOpen("");
          }}
          aria-label={groups ? "All sources" : "Group sources"}
          aria-expanded={groups}
          className={`grid h-10 w-10 place-items-center rounded-xl border ${groups ? "border-olive bg-olive text-white" : "border-rule bg-card text-muted"}`}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M5 5h6v6H5zM13 5h6v6h-6zM5 13h6v6H5zM13 13h6v6h-6z" />
          </svg>
        </button>
        {onClose ? (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close recipe sources"
          className="grid h-10 w-10 place-items-center rounded-xl border border-olive bg-olive text-white"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 8.5 12 4.5 20 8.5 12 12.5 4 8.5Z" />
            <path d="M4 12 12 16 20 12" />
            <path d="M4 15.5 12 19.5 20 15.5" />
          </svg>
        </button>
        ) : null}
        </div>
      </div>
      <p className="mt-1 text-muted">Cooks and packs the house pulled from. Suggest a cook, YouTube channel, or Instagram page, or bring in the full public catalog.</p>

      <button
        type="button"
        disabled={Boolean(busy)}
        onClick={() => void pullAll()}
        className="mt-5 h-12 w-full rounded-xl bg-terracotta font-semibold text-white disabled:opacity-50"
      >
        {busy === "*" ? "Bringing in everything…" : "Bring in everything"}
      </button>

      <div className="mt-3">
        <SourceSuggest
          compact
          actionLabel="Add"
          onImported={async () => {
            await load();
            onChanged?.();
          }}
        />
      </div>

      <div className="relative mt-3">
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setHighlight(-1);
            setOpen("");
          }}
          onKeyDown={onSearchKey}
          placeholder="Search sources we already have"
          autoComplete="off"
          type="search"
          className="h-11 w-full rounded-xl border border-rule bg-card px-3 text-sm"
        />
        {suggestions.length ? (
          <ul className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-rule bg-card shadow-sm">
            {suggestions.map((source, i) => (
              <li key={`${source.via}-${source.name}`}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pickSource(source)}
                  className={`w-full px-3 py-2 text-left ${i === highlight ? "bg-olive/15" : ""}`}
                >
                  <span className="block text-sm">{source.name}</span>
                  <span className="block text-xs text-muted">
                    {kindLabel(source.kind)} · {source.count} {source.count === 1 ? "recipe" : "recipes"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {!sources ? (
        <p className="mt-6 text-sm text-muted">Loading sources…</p>
      ) : !sources.length ? (
        <p className="mt-6 text-sm text-muted">No sources yet. Suggest a cook above.</p>
      ) : groups && !kind && !needle ? (
        <div className="mt-5 grid grid-cols-2 gap-2">
          {SOURCE_KINDS.map((row) => {
            const n = sources.filter((s) => s.kind === row.id).length;
            if (!n) return null;
            return (
              <button
                key={row.id}
                type="button"
                onClick={() => setKind(row.id)}
                className="rounded-xl border border-rule bg-card px-3 py-4 text-left"
              >
                <span className="block font-serif text-2xl leading-tight">{row.label}</span>
                <span className="text-xs text-muted">{n} {n === 1 ? "source" : "sources"}</span>
              </button>
            );
          })}
        </div>
      ) : !visible.length ? (
        <p className="mt-6 text-sm text-muted">{needle ? `No sources match “${query.trim()}”.` : "No sources in this group."}</p>
      ) : (
        <ul className="mt-5 space-y-3">
          {visible.map((source) => (
            <li key={`${source.via}-${source.name}`} className="rounded-xl border border-rule bg-card p-3">
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setOpen((cur) => (cur === source.name ? "" : source.name))}
                  aria-expanded={open === source.name}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="font-serif text-2xl leading-tight">{source.name}</p>
                  <p className="text-xs text-muted">
                    {source.count} {source.count === 1 ? "recipe" : "recipes"}
                    {source.url ? ` · ${source.url.replace(/^https?:\/\/(www\.)?/, "")}` : ""}
                  </p>
                </button>
                {source.pullable ? (
                  <button
                    type="button"
                    disabled={Boolean(busy)}
                    onClick={() => void pull(source.name)}
                    className="shrink-0 rounded-full bg-olive px-3 py-1 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    {busy === source.name ? "Fetching…" : "Get more"}
                  </button>
                ) : null}
              </div>
              {open === source.name ? (
                <ul className="mt-2 divide-y divide-rule">
                  {source.recipes.map((row) => (
                    <li key={row.id} className="py-1.5">
                      <p className="text-sm leading-tight">{row.title}</p>
                      {row.cuisine ? <p className="text-xs capitalize text-muted">{row.cuisine}</p> : null}
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {note ? <p className="mt-4 text-sm text-olive">{note}</p> : null}
      {error ? <p className="mt-4 text-sm text-pass">{error}</p> : null}
    </div>
  );
}
