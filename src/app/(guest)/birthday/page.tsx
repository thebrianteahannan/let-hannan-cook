"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BirthdayCatalog, resolveBirthdayPhoto } from "@/components/BirthdayCatalog";
import { PageLoading } from "@/components/PageLoading";
import { RecipePhoto } from "@/components/RecipePhoto";
import { BIRTHDAY_KINDS, type BirthdayItem, type BirthdayKind, type BirthdayPerson } from "@/lib/birthday-kinds";
import { MONTHS, formatBirthday, whenBirthday } from "@/lib/birthday-date";

function daysInMonth(month: number) {
  return new Date(2024, month, 0).getDate();
}

export default function BirthdayPage() {
  const router = useRouter();
  const [me, setMe] = useState<BirthdayPerson | null>(null);
  const [house, setHouse] = useState<BirthdayPerson[]>([]);
  const [kind, setKind] = useState<BirthdayKind>("recipe");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [month, setMonth] = useState(0);
  const [day, setDay] = useState(1);

  function apply(data: { me?: BirthdayPerson; house?: BirthdayPerson[] }) {
    if (data.me) {
      setMe(data.me);
      if (data.me.birthdayMmdd) {
        const [mm, dd] = data.me.birthdayMmdd.split("-").map(Number);
        setMonth(mm);
        setDay(dd);
      } else {
        setMonth(0);
        setDay(1);
      }
    }
    if (data.house) setHouse(data.house);
  }

  useEffect(() => {
    void fetch("/api/birthday")
      .then((res) => {
        if (res.status === 401) {
          router.replace("/");
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data) apply(data);
      })
      .catch(() => setMe(null));
  }, [router]);

  const picked = useMemo(() => {
    const map = new Map<BirthdayKind, Set<number>>();
    for (const row of BIRTHDAY_KINDS) map.set(row.id, new Set());
    for (const row of me?.items || []) map.get(row.kind)?.add(row.itemId);
    return map;
  }, [me]);

  async function send(method: string, url: string, body: object) {
    setError("");
    setBusy(true);
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (res.status === 401) {
        router.replace("/");
        return;
      }
      if (!res.ok) throw new Error(data.error || "Could not update");
      apply(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update");
    } finally {
      setBusy(false);
    }
  }

  const soon = house.filter((row) => row.daysUntil != null && row.daysUntil <= 21);
  const maxDay = month ? daysInMonth(month) : 31;

  if (!me) {
    return <PageLoading page="birthday" />;
  }

  return (
    <main className="mx-auto max-w-lg px-4 pb-10 pt-6">
      <h1 className="font-serif text-4xl">Birthday</h1>
      <p className="mt-1 text-muted">Pick what you want. Change it anytime. The house can see it when your day comes around.</p>

      {soon.length ? (
        <section className="mt-5 rounded-xl border border-terracotta bg-card p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-terracotta">Coming up</p>
          {soon.map((row) => (
            <p key={row.guestId} className="mt-1 text-sm">
              <span className="font-semibold">{row.guestId === me.guestId ? "You" : row.displayName}</span>
              {" · "}
              {formatBirthday(row.birthdayMmdd)} · {whenBirthday(row.daysUntil)}
              {row.items.length ? ` · ${row.items.map((item) => item.title).join(", ")}` : " · nothing picked yet"}
            </p>
          ))}
        </section>
      ) : null}

      <section className="mt-6">
        <h2 className="font-serif text-2xl">When&apos;s yours?</h2>
        <div className="mt-2 flex gap-2">
          <select
            value={month}
            onChange={(e) => {
              const next = Number(e.target.value);
              setMonth(next);
              const cap = next ? daysInMonth(next) : 31;
              const nextDay = Math.min(day, cap);
              setDay(nextDay);
              void send("PATCH", "/api/birthday", { birthdayMmdd: next ? `${next}-${nextDay}` : "" });
            }}
            className="h-11 flex-1 rounded-xl border border-rule bg-card px-3 text-sm"
          >
            <option value={0}>Month</option>
            {MONTHS.map((name, i) => (
              <option key={name} value={i + 1}>
                {name}
              </option>
            ))}
          </select>
          <select
            value={day}
            disabled={!month}
            onChange={(e) => {
              const next = Number(e.target.value);
              setDay(next);
              void send("PATCH", "/api/birthday", { birthdayMmdd: `${month}-${next}` });
            }}
            className="h-11 w-24 rounded-xl border border-rule bg-card px-3 text-sm disabled:opacity-50"
          >
            {Array.from({ length: maxDay }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
        <p className="mt-1 text-xs text-muted">Optional. You can still pick food without a date.</p>
      </section>

      <section className="mt-6">
        <h2 className="font-serif text-2xl">What I want</h2>
        <p className="mt-1 text-sm text-muted">Tap the × on a pick to take it off your list.</p>
        {BIRTHDAY_KINDS.map((row) => {
          const items = (me.items || []).filter((item) => item.kind === row.id);
          return (
            <div key={row.id} className="mt-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-olive">{row.label}</p>
              {!items.length ? (
                <p className="mt-1 text-sm text-muted">Nothing yet.</p>
              ) : (
                <ul className="mt-1 flex flex-wrap gap-2">
                  {items.map((item) => (
                    <PickChip key={`${item.kind}-${item.itemId}`} item={item} busy={busy} onRemove={() => void send("POST", "/api/birthday/items", { kind: item.kind, itemId: item.itemId })} />
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </section>

      <section className="mt-6">
        <h2 className="font-serif text-2xl">Add to my birthday</h2>
        <div className="chip-row mt-2 flex gap-2 overflow-x-auto pb-1">
          {BIRTHDAY_KINDS.map((row) => (
            <button
              key={row.id}
              type="button"
              onClick={() => setKind(row.id)}
              className={`h-8 shrink-0 rounded-full px-3 text-xs font-semibold ${kind === row.id ? "bg-terracotta text-white" : "bg-card text-muted"}`}
            >
              {row.label}
            </button>
          ))}
        </div>
        <div className="mt-3">
          <BirthdayCatalog
            kind={kind}
            picked={picked.get(kind) || new Set()}
            busy={busy}
            onToggle={(itemId) => void send("POST", "/api/birthday/items", { kind, itemId })}
          />
        </div>
      </section>

      <section className="mt-8">
        <h2 className="font-serif text-2xl">The house</h2>
        <ul className="mt-3 space-y-3">
          {house.map((row) => (
            <li key={row.guestId} className="rounded-xl border border-rule bg-card p-3">
              <p className="font-serif text-2xl leading-tight">{row.guestId === me.guestId ? "You" : row.displayName}</p>
              <p className="text-xs text-muted">
                {row.birthdayMmdd
                  ? `${formatBirthday(row.birthdayMmdd)}${row.daysUntil != null && row.daysUntil <= 60 ? ` · ${whenBirthday(row.daysUntil)}` : ""}`
                  : "No date yet"}
              </p>
              {row.items.length ? (
                <p className="mt-1 text-sm capitalize">{row.items.map((item) => item.title).join(" · ")}</p>
              ) : (
                <p className="mt-1 text-sm text-muted">Nothing picked yet.</p>
              )}
            </li>
          ))}
        </ul>
      </section>
      {error ? <p className="mt-4 text-sm text-pass">{error}</p> : null}
    </main>
  );
}

function PickChip({ item, busy, onRemove }: { item: BirthdayItem; busy: boolean; onRemove: () => void }) {
  const photo = resolveBirthdayPhoto(item.kind);
  return (
    <span className="flex max-w-full items-center gap-2 rounded-full border border-rule bg-card py-1 pl-1 pr-1">
      <span className="h-8 w-8 shrink-0 overflow-hidden rounded-full">
        <RecipePhoto
          title={item.title}
          cuisine={item.category}
          imageUrl={item.imageUrl}
          compact
          resolve={Boolean(photo)}
          resolveUrl={photo || undefined}
        />
      </span>
      <span className="truncate text-sm capitalize">{item.title}</span>
      <button
        type="button"
        disabled={busy}
        onClick={onRemove}
        aria-label={`Remove ${item.title}`}
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-semibold text-pass disabled:opacity-50"
      >
        ×
      </button>
    </span>
  );
}
