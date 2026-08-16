"use client";

import { useMemo } from "react";
import { cueParts, offsiteMethod, recipeCues, splitMethod } from "@/lib/recipe-cues";
import { publisherOf } from "@/lib/source-kinds";

function sourceLabel(sourceName: string, url: string) {
  const pub = publisherOf(sourceName) || publisherOf(url);
  if (pub) return pub.name;
  const raw = (sourceName || url).trim();
  if (!raw) return "the source page";
  try {
    return new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`).hostname.replace(/^www\./, "");
  } catch {
    return raw;
  }
}

export function RecipeMethod({
  instructions,
  compact = false,
  sourceName = "",
  sourceUrl = "",
  onCook,
}: {
  instructions: string;
  compact?: boolean;
  sourceName?: string;
  sourceUrl?: string;
  onCook?: () => void;
}) {
  const offsite = useMemo(() => offsiteMethod(instructions, sourceUrl), [instructions, sourceUrl]);
  const steps = useMemo(() => splitMethod(instructions), [instructions]);
  const cues = useMemo(() => recipeCues(instructions), [instructions]);
  const where = sourceLabel(sourceName, offsite.url);

  if (offsite.offsite) {
    return (
      <div className={compact ? "" : "mt-4"}>
        <p className={`font-semibold text-olive ${compact ? "mb-1" : ""}`}>Method</p>
        <div className={`rounded-xl border border-rule bg-card p-3 ${compact ? "" : "mt-1"}`}>
          <p className="text-sm">This catalog only sent the ingredients, not the steps.</p>
          <p className="mt-1 text-sm text-muted">The write-up lives on {where}. We do not copy methods off other sites.</p>
          {offsite.url ? (
            <a
              href={offsite.url}
              target="_blank"
              rel="noreferrer"
              onPointerDown={(e) => e.stopPropagation()}
              className="mt-3 flex h-10 items-center justify-center rounded-xl bg-olive text-sm font-semibold text-white"
            >
              Open the method on {where}
            </a>
          ) : (
            <p className="mt-2 text-sm text-pass">No source link was saved for this one.</p>
          )}
        </div>
      </div>
    );
  }

  const cookButton = onCook && !compact ? (
    <button type="button" onClick={onCook} className="mt-4 h-12 w-full rounded-xl bg-terracotta text-sm font-semibold text-white">
      Cook this now
    </button>
  ) : null;

  return (
    <div className={compact ? "" : "mt-4"}>
      <p className={`font-semibold text-olive ${compact ? "mb-1" : ""}`}>Method</p>
      {cues.length ? (
        <div className={`rounded-xl border border-terracotta/40 bg-terracotta/10 p-3 ${compact ? "mb-3" : "mt-2"}`}>
          <p className="font-semibold text-terracotta">Don't miss</p>
          <p className="mt-0.5 text-xs text-muted">The easy-to-skip bits hiding in the method.</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {cues.map((cue) => (
              <li key={cue}>{cue}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <ol className={`list-decimal space-y-2 pl-5 text-base ${cues.length && !compact ? "mt-3" : compact ? "" : "mt-1"}`}>
        {steps.map((step, i) => {
          const parts = cueParts(step, cues);
          const hot = parts.some((part) => part.hit);
          return (
            <li key={`${i}-${step.slice(0, 40)}`} className={hot ? "rounded-lg bg-terracotta/10 px-2 py-1" : ""}>
              {parts.map((part, j) =>
                part.hit ? (
                  <strong key={j} className="font-semibold text-terracotta">
                    {part.text}
                  </strong>
                ) : (
                  <span key={j}>{part.text}</span>
                ),
              )}
            </li>
          );
        })}
      </ol>
      {cookButton}
    </div>
  );
}
