"use client";

import { useEffect, useState } from "react";
import { COMMON_ALLERGIES } from "@/lib/allergy-names";
import { EAT_STYLES, eatStyleName } from "@/lib/eat-style";

type Person = {
  id: number;
  displayName: string;
  eatingOn: boolean;
  allergies: string[];
  eatStyle?: string;
  eatNote?: string;
};

type House = { meId: number; kitchens: Person[] };

export function EatingBar({ onChange }: { onChange?: () => void }) {
  const [house, setHouse] = useState<House | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch("/api/household");
    if (!res.ok) return;
    setHouse(await res.json());
  }

  useEffect(() => {
    void load();
  }, []);

  async function patch(body: object) {
    setError("");
    const res = await fetch("/api/household", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not update who is eating");
      return;
    }
    setHouse(data);
    onChange?.();
  }

  if (!house?.kitchens.length) return null;
  const mine = house.kitchens.find((row) => row.id === house.meId);
  const here = house.kitchens.filter((row) => row.eatingOn);

  return (
    <section className="mt-4 rounded-xl border border-rule bg-card p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-olive">Who's eating</p>
      <p className="mt-1 text-sm text-muted">
        {here.length ? `Considering ${here.map((row) => row.displayName).join(", ")}.` : "Nobody is marked as here."} Turn someone off if they're out — their allergies won't block dinner. We sort Available toward how the people here like to eat.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {house.kitchens.map((person) => (
          <button
            key={person.id}
            type="button"
            onClick={() => void patch({ eatingId: person.id, eatingOn: !person.eatingOn })}
            className={`rounded-full px-3 py-1 text-sm font-semibold ${
              person.eatingOn ? "bg-olive text-white" : "border border-rule text-muted"
            }`}
          >
            {person.id === house.meId ? "You" : person.displayName}
            {person.eatStyle ? ` · ${eatStyleName(person.eatStyle).toLowerCase()}` : ""}
            {person.allergies.length ? ` · ${person.allergies.join(", ")}` : ""}
            {person.eatingOn ? "" : " · out"}
          </button>
        ))}
      </div>
      {mine ? (
        <div className="mt-3 border-t border-rule pt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-olive">How you like to eat</p>
          <p className="mt-1 text-xs text-muted">A tag, not a rule. We bump matching dishes up; we do not hide the rest.</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => void patch({ eatStyle: "" })}
              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${mine.eatStyle ? "border border-rule text-muted" : "bg-olive text-white"}`}
            >
              No tag
            </button>
            {EAT_STYLES.map((row) => (
              <button
                key={row.id}
                type="button"
                onClick={() => void patch({ eatStyle: row.id })}
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  mine.eatStyle === row.id ? "bg-olive text-white" : "border border-rule text-muted"
                }`}
              >
                {row.name}
              </button>
            ))}
          </div>
          {mine.eatStyle ? (
            <p className="mt-1 text-xs text-muted">{EAT_STYLES.find((row) => row.id === mine.eatStyle)?.blurb}</p>
          ) : null}
          {mine.eatNote ? <p className="mt-1 text-xs text-olive">{mine.eatNote}</p> : null}
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-olive">Your allergies</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {mine.allergies.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => void patch({ allergies: mine.allergies.filter((row) => row !== name) })}
                className="rounded-full bg-pass/10 px-2.5 py-1 text-xs font-semibold text-pass"
              >
                {name} ×
              </button>
            ))}
            {COMMON_ALLERGIES.filter((name) => !mine.allergies.includes(name)).slice(0, 6).map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => void patch({ allergies: [...mine.allergies, name] })}
                className="rounded-full border border-rule px-2.5 py-1 text-xs font-semibold text-muted"
              >
                + {name}
              </button>
            ))}
          </div>
          <form
            className="mt-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const name = draft.trim();
              if (!name) return;
              void patch({ allergies: [...mine.allergies, name] });
              setDraft("");
            }}
          >
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Add an allergy"
              className="h-9 min-w-0 flex-1 rounded-lg border border-rule bg-cream px-3 text-sm"
            />
            <button type="submit" className="h-9 rounded-lg bg-olive px-3 text-xs font-semibold text-white">
              Add
            </button>
          </form>
        </div>
      ) : null}
      {error ? <p className="mt-2 text-xs text-pass">{error}</p> : null}
    </section>
  );
}
