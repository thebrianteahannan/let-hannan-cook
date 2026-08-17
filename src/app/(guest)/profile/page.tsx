"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BirthdaySection } from "@/components/BirthdaySection";
import { PageLoading } from "@/components/PageLoading";
import { PersonTaste } from "@/components/PersonTaste";
import { RecipePhoto } from "@/components/RecipePhoto";
import type { GuestProfile } from "@/lib/profile";

type Tab = "likes" | "added" | "birthday";

function tabFromHash(): Tab {
  const id = typeof window === "undefined" ? "" : window.location.hash.replace("#", "");
  if (id === "added" || id === "birthday") return id;
  return "likes";
}

export default function ProfilePage() {
  const router = useRouter();
  const [data, setData] = useState<GuestProfile | null>(null);
  const [tab, setTab] = useState<Tab>("likes");

  useEffect(() => {
    void fetch("/api/profile")
      .then((res) => {
        if (res.status === 401) {
          router.replace("/");
          return null;
        }
        return res.json();
      })
      .then((next) => {
        if (next) setData(next);
      })
      .catch(() => setData(null));
  }, [router]);

  useEffect(() => {
    if (!data) return;
    setTab(tabFromHash());
  }, [data]);

  function pick(next: Tab) {
    setTab(next);
    window.history.replaceState(null, "", next === "likes" ? "/profile" : `/profile#${next}`);
  }

  if (!data) return <PageLoading page="birthday" />;

  return (
    <main className="mx-auto max-w-lg px-4 pb-10 pt-6">
      <h1 className="font-serif text-4xl">{data.name}</h1>
      <p className="mt-1 text-muted">Your likes, what you added, and birthday.</p>
      <div className="mt-4 flex rounded-xl border border-rule bg-card p-1">
        <button
          type="button"
          onClick={() => pick("likes")}
          className={`h-10 flex-1 rounded-lg text-sm font-semibold ${tab === "likes" ? "bg-terracotta text-white" : "text-muted"}`}
        >
          Likes
        </button>
        <button
          type="button"
          onClick={() => pick("added")}
          className={`h-10 flex-1 rounded-lg text-sm font-semibold ${tab === "added" ? "bg-olive text-white" : "text-muted"}`}
        >
          Added
        </button>
        <button
          type="button"
          onClick={() => pick("birthday")}
          className={`h-10 flex-1 rounded-lg text-sm font-semibold ${tab === "birthday" ? "bg-gold text-[#2A241F]" : "text-muted"}`}
        >
          Birthday
        </button>
      </div>

      {tab === "likes" ? (
        <section className="mt-6">
          <PersonTaste taste={data.taste} mine />
          <p className="mt-4 text-sm text-muted">From Like // Pass. Passes stay off this list.</p>
          {!data.likes.length ? (
            <p className="mt-3 text-sm text-muted">Nothing liked yet. Like cards on Like // Pass and they show up here.</p>
          ) : (
            data.likes.map((group) => (
              <div key={group.kind} className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-olive">{group.label}</p>
                <ul className="mt-2 divide-y divide-rule rounded-xl border border-rule bg-card">
                  {group.items.map((row) => (
                    <li key={`${group.kind}-${row.id}`} className="flex items-center gap-3 p-2">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg">
                        <RecipePhoto title={row.title} cuisine={row.category} imageUrl={row.imageUrl} compact />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold capitalize">{row.title}</p>
                        {row.category ? <p className="text-xs capitalize text-muted">{row.category}</p> : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </section>
      ) : null}

      {tab === "added" ? (
        <section className="mt-6">
          <p className="text-sm text-muted">Recipe requests, suggestions, cooked dishes, and extras you put on Shopping.</p>
          {!data.added.length ? (
            <p className="mt-3 text-sm text-muted">Nothing added yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-rule rounded-xl border border-rule bg-card">
              {data.added.map((row, i) => (
                <li key={`${row.group}-${row.title}-${i}`} className="px-3 py-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-olive">{row.group}</p>
                  <p className="text-sm capitalize">{row.title}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {tab === "birthday" ? (
        <section className="mt-6">
          <BirthdaySection />
        </section>
      ) : null}
    </main>
  );
}
