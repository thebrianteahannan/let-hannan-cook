"use client";

import { useEffect, useState } from "react";

import { SourceSuggest } from "@/components/SourceSuggest";

type Feed = { name: string; count: number };

export function FeedBar({
  feed,
  onFeed,
  onImported,
}: {
  feed: string;
  onFeed: (name: string) => void;
  onImported: () => void;
}) {
  const [feeds, setFeeds] = useState<Feed[]>([]);

  async function load() {
    const res = await fetch("/api/feeds");
    if (!res.ok) return;
    const data = await res.json();
    setFeeds(data.feeds || []);
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="mb-2">
      <div className="chip-row flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => onFeed("All")}
          className={`h-8 shrink-0 rounded-full px-3 text-xs font-semibold ${feed === "All" ? "bg-terracotta text-white" : "bg-card text-muted"}`}
        >
          All
        </button>
        {feeds.map((item) => (
          <button
            key={item.name}
            type="button"
            onClick={() => onFeed(item.name)}
            className={`h-8 shrink-0 rounded-full px-3 text-xs font-semibold ${feed === item.name ? "bg-olive text-white" : "bg-card text-muted"}`}
          >
            {item.name} · {item.count}
          </button>
        ))}
      </div>
      <div className="mt-2">
        <SourceSuggest
          compact
          onImported={(feedName) => {
            void load();
            onFeed(feedName);
            onImported();
          }}
        />
      </div>
    </div>
  );
}
