"use client";

import { useEffect, useState } from "react";
import { PageLoading } from "@/components/PageLoading";

type Stats = { recipes: number; sources: number; feeds: { name: string; count: number }[] };

export function RecipeLoading() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let alive = true;
    void fetch("/api/browse/stats")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!alive || !data) return;
        setStats({
          recipes: Number(data.recipes) || 0,
          sources: Number(data.sources) || 0,
          feeds: Array.isArray(data.feeds) ? data.feeds : [],
        });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  return <PageLoading page="recipes" count={stats?.recipes ?? null} sources={stats?.sources} chips={stats?.feeds} />;
}
