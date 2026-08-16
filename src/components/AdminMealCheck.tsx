"use client";

import { FormEvent, useState } from "react";
import { preparePantryPhotos } from "@/lib/photo-prep";
import { eatStyleName } from "@/lib/eat-style";
import type { AgeBand, MealCheck } from "@/lib/meal-check";

type Person = { id: number; displayName: string; allergies?: string[]; eatStyle?: string };

const BANDS: { id: AgeBand; label: string }[] = [
  { id: "child", label: "Child" },
  { id: "teen", label: "Teen" },
  { id: "adult", label: "Adult" },
];

const NUTRIENTS: { key: keyof MealCheck; label: string; suffix: string }[] = [
  { key: "calories", label: "Calories", suffix: "" },
  { key: "proteinG", label: "Protein", suffix: " g" },
  { key: "carbsG", label: "Carbs", suffix: " g" },
  { key: "fatG", label: "Fat", suffix: " g" },
  { key: "satFatG", label: "Sat fat", suffix: " g" },
  { key: "fiberG", label: "Fiber", suffix: " g" },
  { key: "sugarG", label: "Sugar", suffix: " g" },
  { key: "sodiumMg", label: "Sodium", suffix: " mg" },
  { key: "cholesterolMg", label: "Cholesterol", suffix: " mg" },
];

function verdictClass(verdict: MealCheck["verdict"]) {
  if (verdict === "good") return "bg-olive text-white";
  if (verdict === "okay") return "bg-gold text-ink";
  return "bg-pass text-white";
}

export function AdminMealCheck({ people, meId }: { people: Person[]; meId: number | null }) {
  const [guestId, setGuestId] = useState(meId || people[0]?.id || 0);
  const [ageBand, setAgeBand] = useState<AgeBand>("adult");
  const [preview, setPreview] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<MealCheck | null>(null);

  function addFile(list: FileList | null) {
    const next = list?.[0];
    if (!next || !next.type.startsWith("image/")) return;
    setFile(next);
    setPreview(URL.createObjectURL(next));
    setResult(null);
    setError("");
  }

  async function onCheck(e: FormEvent) {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const prepared = await preparePantryPhotos([file]);
      const form = new FormData();
      form.append("photo", prepared.photos[0] || file);
      form.append("guestId", String(guestId));
      form.append("ageBand", ageBand);
      const res = await fetch("/api/cook/meal-check", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not read the plate");
      setResult(data as MealCheck);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read the plate");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-rule bg-card p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-olive">Meal check</p>
        <p className="mt-1 text-sm text-muted">
          Photo a plate, pick who it is for. We estimate nutrients and flag allergies, gaps, and kitchen concerns. Uses that person's eating style. Not medical advice. The photo is not saved.
        </p>
        <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-olive">Who is eating</p>
        <div className="mt-2 flex flex-wrap gap-1">
          {people.map((person) => (
            <button
              key={person.id}
              type="button"
              onClick={() => setGuestId(person.id)}
              className={`h-8 rounded-full px-3 text-xs font-semibold ${guestId === person.id ? "bg-olive text-white" : "bg-cream text-muted"}`}
            >
              {person.displayName}
              {person.eatStyle ? ` · ${eatStyleName(person.eatStyle).toLowerCase()}` : ""}
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-1">
          {BANDS.map((row) => (
            <button
              key={row.id}
              type="button"
              onClick={() => setAgeBand(row.id)}
              className={`h-8 rounded-full px-3 text-xs font-semibold ${ageBand === row.id ? "bg-terracotta text-white" : "bg-cream text-muted"}`}
            >
              {row.label}
            </button>
          ))}
        </div>
        <form onSubmit={(e) => void onCheck(e)} className="mt-4 space-y-3">
          <div className="flex gap-2">
            <label className="flex h-11 flex-1 cursor-pointer items-center justify-center rounded-xl bg-terracotta text-sm font-semibold text-white">
              Take photo
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => addFile(e.target.files)} />
            </label>
            <label className="flex h-11 flex-1 cursor-pointer items-center justify-center rounded-xl border border-rule bg-cream text-sm font-semibold">
              Upload
              <input type="file" accept="image/*" className="hidden" onChange={(e) => addFile(e.target.files)} />
            </label>
          </div>
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Plate to check" className="max-h-56 w-full rounded-xl object-cover" />
          ) : null}
          <button
            type="submit"
            disabled={!file || !guestId || busy}
            className="h-11 w-full rounded-xl bg-olive text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy ? "Reading the plate…" : "Check this meal"}
          </button>
        </form>
        {error ? <p className="mt-3 text-sm text-pass">{error}</p> : null}
      </div>

      {result ? (
        <article className="rounded-2xl border border-rule bg-card p-4">
          <p className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${verdictClass(result.verdict)}`}>
            {result.verdict === "good" ? "Good meal" : result.verdict === "okay" ? "Okay" : "Be careful"}
          </p>
          <h2 className="mt-2 font-serif text-2xl">{result.title}</h2>
          <p className="mt-1 text-sm text-muted">{result.summary}</p>
          <p className="mt-1 text-xs capitalize text-olive">
            {result.foods.join(" · ")} · {result.portion}
          </p>
          <dl className="mt-4 grid grid-cols-3 gap-2">
            {NUTRIENTS.map((row) => (
              <div key={row.key} className="rounded-xl bg-cream px-2 py-2">
                <dt className="text-[10px] font-semibold uppercase tracking-wide text-muted">{row.label}</dt>
                <dd className="font-semibold tabular-nums">
                  {result[row.key] as number}
                  {row.suffix}
                </dd>
              </div>
            ))}
          </dl>
          {result.good.length ? (
            <p className="mt-3 text-sm text-olive">Looks good: {result.good.join(", ")}.</p>
          ) : null}
          {result.missing.length ? (
            <p className="mt-2 text-sm">Missing: {result.missing.join(", ")}.</p>
          ) : null}
          {result.concerns.length ? (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-pass">
              {result.concerns.map((row) => (
                <li key={row}>{row}</li>
              ))}
            </ul>
          ) : null}
          <p className="mt-3 text-xs text-muted">{result.disclaimer}</p>
        </article>
      ) : null}
    </section>
  );
}
