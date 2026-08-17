"use client";

import { useEffect, useState } from "react";
import { RecipeHero } from "@/components/RecipeHero";

export function RecipePhoto({
  title,
  cuisine,
  imageUrl,
  fallbackUrls = [],
  resolve = false,
  resolveUrl = "/api/foods/image",
  className = "",
  compact = false,
}: {
  title: string;
  cuisine: string;
  imageUrl?: string;
  fallbackUrls?: string[];
  resolve?: boolean;
  resolveUrl?: string;
  className?: string;
  compact?: boolean;
}) {
  const urls = [imageUrl, ...fallbackUrls].filter((u): u is string => Boolean(u));
  const [idx, setIdx] = useState(0);
  const [extra, setExtra] = useState("");
  const [broke, setBroke] = useState(false);
  const src = extra || urls[idx];
  const show = Boolean(src) && !broke;

  useEffect(() => {
    setIdx(0);
    setExtra("");
    setBroke(false);
  }, [title, imageUrl]);

  useEffect(() => {
    if (src || !resolve || broke) return;
    let alive = true;
    void fetch(`${resolveUrl}?name=${encodeURIComponent(title)}`)
      .then((res) => (res.ok ? res.json() : { imageUrl: "" }))
      .then((data) => {
        if (!alive) return;
        if (data.imageUrl) setExtra(data.imageUrl);
        else setBroke(true);
      })
      .catch(() => {
        if (alive) setBroke(true);
      });
    return () => {
      alive = false;
    };
  }, [broke, resolve, resolveUrl, src, title]);

  function onError() {
    if (idx + 1 < urls.length) {
      setIdx((n) => n + 1);
      return;
    }
    if (resolve && !extra) {
      void fetch(`${resolveUrl}?name=${encodeURIComponent(title)}`)
        .then((res) => (res.ok ? res.json() : { imageUrl: "" }))
        .then((data) => {
          if (data.imageUrl && data.imageUrl !== src) setExtra(data.imageUrl);
          else setBroke(true);
        })
        .catch(() => setBroke(true));
      return;
    }
    setBroke(true);
  }

  return (
    <div className={`relative h-full w-full overflow-hidden ${className}`}>
      {show ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={title} draggable={false} className="h-full w-full select-none object-cover" onError={onError} />
      ) : (
        <RecipeHero title={title} cuisine={cuisine} />
      )}
      {show && !compact ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent px-5 pb-4 pt-16">
          <p className="font-serif text-3xl leading-tight text-white">{title}</p>
        </div>
      ) : null}
    </div>
  );
}
