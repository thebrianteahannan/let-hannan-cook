"use client";

import { useEffect, useMemo, useState } from "react";
import { cookAlongScript, cookAlongTotal, formatCookClock, LONG_WAIT_SEC, type CookBeat } from "@/lib/cook-along";
import { overviewLines, speakBeat, speakCook, speakCookAll, stopCookSpeech } from "@/lib/cook-speech";
import type { RecipeCard } from "@/lib/types";

const SAVE = "lhc-cook-along";

type Clock = { left: number; over: number };
type Saved = {
  recipeId: number;
  index: number;
  left: number;
  over: number;
  paused: boolean;
  voice: boolean;
  armed: boolean;
};

const KIND_LABEL: Record<CookBeat["kind"], string> = {
  gather: "Get ready",
  prep: "Prep",
  do: "Now",
  wait: "Wait",
};

function loadSaved(recipeId: number): Saved | null {
  try {
    const raw = sessionStorage.getItem(SAVE);
    if (!raw) return null;
    const row = JSON.parse(raw) as Saved;
    return row.recipeId === recipeId ? row : null;
  } catch {
    return null;
  }
}

export function CookAlong({ recipe, onClose }: { recipe: RecipeCard; onClose: () => void }) {
  const beats = useMemo(
    () => cookAlongScript(recipe.instructions, recipe.ingredients, recipe.sourceUrl),
    [recipe.instructions, recipe.ingredients, recipe.sourceUrl],
  );
  const saved = useMemo(() => loadSaved(recipe.id), [recipe.id]);
  const start = saved && saved.index < beats.length ? saved : null;
  const [index, setIndex] = useState(start?.index || 0);
  const [clock, setClock] = useState<Clock>({ left: start?.left ?? beats[0]?.seconds ?? 0, over: start?.over || 0 });
  const [paused, setPaused] = useState(start?.paused ?? false);
  const [voice, setVoice] = useState(start?.voice ?? true);
  const [armed, setArmed] = useState(start?.armed ?? true);
  const [finished, setFinished] = useState(!beats.length);
  const [cooked, setCooked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [overview, setOverview] = useState(false);
  const beat = beats[index];
  const total = cookAlongTotal(beats);
  const prev = beats[index - 1];
  const next = beats[index + 1];

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    let lock: { release: () => Promise<void> } | null = null;
    const grab = () => {
      const api = navigator.wakeLock;
      if (!api) return;
      void api.request("screen").then((row) => {
        lock = row;
      }).catch(() => {});
    };
    grab();
    const onVis = () => {
      if (document.visibilityState === "visible") grab();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("visibilitychange", onVis);
      void lock?.release();
      stopCookSpeech();
    };
  }, []);

  useEffect(() => {
    if (finished || !beats.length) {
      sessionStorage.removeItem(SAVE);
      return;
    }
    sessionStorage.setItem(
      SAVE,
      JSON.stringify({ recipeId: recipe.id, index, left: clock.left, over: clock.over, paused, voice, armed } satisfies Saved),
    );
  }, [recipe.id, index, clock, paused, voice, armed, finished, beats.length]);

  useEffect(() => {
    if (overview) return;
    if (!voice || finished || !beat) {
      stopCookSpeech();
      return;
    }
    return speakCook(speakBeat(beat));
  }, [index, voice, finished, beat, overview]);

  useEffect(() => {
    if (!overview || !beats.length) return;
    setPaused(true);
    return speakCookAll(
      overviewLines(beats),
      (i) => {
        const row = beats[i];
        if (!row) return;
        setIndex(i);
        setClock({ left: row.seconds, over: 0 });
        setArmed(true);
        setFinished(false);
      },
      () => {
        const row = beats[0];
        setOverview(false);
        setIndex(0);
        setClock({ left: row?.seconds || 0, over: 0 });
        setArmed(true);
        setPaused(true);
      },
    );
  }, [overview, beats]);

  useEffect(() => {
    if (paused || finished || !armed || !beat) return;
    const t = window.setInterval(() => {
      setClock((cur) => (cur.left > 0 ? { left: cur.left - 1, over: 0 } : { left: 0, over: cur.over + 1 }));
    }, 1000);
    return () => window.clearInterval(t);
  }, [paused, finished, armed, beat, index]);

  function go(nextIndex: number) {
    setOverview(false);
    if (nextIndex < 0) return;
    if (nextIndex >= beats.length) {
      setFinished(true);
      sessionStorage.removeItem(SAVE);
      stopCookSpeech();
      return;
    }
    const row = beats[nextIndex];
    setIndex(nextIndex);
    setClock({ left: row.seconds, over: 0 });
    setArmed(row.kind !== "wait" || row.seconds <= LONG_WAIT_SEC);
    setPaused(false);
  }

  function startOverview() {
    const row = beats[0];
    if (!row) return;
    setFinished(false);
    setIndex(0);
    setClock({ left: row.seconds, over: 0 });
    setArmed(true);
    setPaused(true);
    setVoice(true);
    setOverview(true);
  }

  function startOver() {
    setOverview(false);
    const row = beats[0];
    setFinished(!row);
    setIndex(0);
    setClock({ left: row?.seconds || 0, over: 0 });
    setArmed(true);
    setPaused(false);
    setCooked(false);
  }

  async function markCooked() {
    setBusy(true);
    try {
      const res = await fetch("/api/museum", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipeId: recipe.id }),
      });
      if (res.ok) setCooked(true);
    } finally {
      setBusy(false);
    }
  }

  const overtime = clock.left === 0 && clock.over > 0;

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto overscroll-contain bg-cream px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="mx-auto flex min-h-full max-w-lg flex-col">
        <div className="flex items-center gap-2">
          <button type="button" onClick={onClose} className="h-10 flex-1 rounded-xl border border-rule bg-card text-sm font-semibold">
            Leave
          </button>
          <button
            type="button"
            onClick={() => setVoice((v) => !v)}
            className={`h-10 flex-1 rounded-xl text-sm font-semibold ${voice ? "bg-olive text-white" : "border border-rule bg-card"}`}
          >
            {voice ? "Voice on" : "Voice off"}
          </button>
          {beats.length ? (
            <button
              type="button"
              onClick={() => (overview ? setOverview(false) : startOverview())}
              className={`h-10 flex-1 rounded-xl text-sm font-semibold ${overview ? "bg-terracotta text-white" : "border border-rule bg-card"}`}
            >
              {overview ? "Stop" : "Overview"}
            </button>
          ) : null}
        </div>
        <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-terracotta">Now cooking</p>
        <h2 className="font-serif text-3xl">{recipe.title}</h2>
        {!beats.length ? (
          <p className="mt-4 text-base">This one has no method in the app, so there is nothing to walk through.</p>
        ) : finished ? (
          <div className="mt-8">
            <p className="font-serif text-4xl">That's dinner.</p>
            <p className="mt-2 text-muted">You can mark it cooked, or leave and come back to the recipe.</p>
            <button
              type="button"
              disabled={busy || cooked}
              onClick={() => void markCooked()}
              className={`mt-6 h-12 w-full rounded-xl text-sm font-semibold ${cooked ? "bg-olive text-white" : "bg-terracotta text-white"}`}
            >
              {cooked ? "Cooked ✓" : "Mark as cooked"}
            </button>
            <button type="button" onClick={startOver} className="mt-2 h-12 w-full rounded-xl border border-rule bg-card text-sm font-semibold">
              Start over
            </button>
            <button type="button" onClick={onClose} className="mt-2 h-12 w-full rounded-xl border border-rule bg-card text-sm font-semibold">
              Back to the recipe
            </button>
          </div>
        ) : beat ? (
          <>
            <p className="mt-1 text-sm text-muted">
              {index + 1} of {beats.length} · about {formatCookClock(total)} all in
            </p>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-rule">
              <div className="h-full bg-terracotta" style={{ width: `${((index + 1) / beats.length) * 100}%` }} />
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-olive">{KIND_LABEL[beat.kind]}</p>
            {prev ? <p className="mt-2 text-sm text-muted line-through">{prev.line}</p> : null}
            <p key={beat.id} className="recipe-load-copy mt-2 font-serif text-3xl leading-tight">
              {beat.line}
            </p>
            {beat.detail !== beat.line ? <p className="mt-2 text-base">{beat.detail}</p> : null}
            {next ? <p className="mt-3 text-sm text-muted">Next: {next.line}</p> : null}
            <div className="mt-6 rounded-2xl border border-rule bg-card px-4 py-5 text-center">
              {overview ? (
                <>
                  <p className="font-serif text-3xl">Hearing the whole method</p>
                  <p className="mt-2 text-sm text-muted">No clocks. It walks every step, then you can cook it for real.</p>
                </>
              ) : !armed ? (
                <>
                  <p className="font-serif text-5xl">{formatCookClock(beat.seconds)}</p>
                  <p className="mt-2 text-sm text-muted">A long wait. Start the timer, or skip ahead and come back.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setArmed(true);
                      setPaused(false);
                    }}
                    className="mt-4 h-12 w-full rounded-xl bg-olive text-sm font-semibold text-white"
                  >
                    Keep time
                  </button>
                </>
              ) : (
                <>
                  <p className={`font-serif text-6xl ${overtime ? "text-terracotta" : ""}`}>
                    {overtime ? `+${formatCookClock(clock.over)}` : formatCookClock(clock.left)}
                  </p>
                  <p className="mt-2 text-sm text-muted">
                    {paused
                      ? "Paused. The clock waits with you."
                      : overtime
                        ? "Take the time you need. Next when you're done."
                        : beat.kind === "wait"
                          ? "I'll keep time. Pause if you walk away."
                          : "Pause if this is taking longer. Next when you're done."}
                  </p>
                </>
              )}
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => go(index - 1)}
                className="h-12 flex-1 rounded-xl border border-rule bg-card text-sm font-semibold disabled:opacity-40"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                disabled={!armed}
                className={`h-12 flex-1 rounded-xl text-sm font-semibold disabled:opacity-40 ${paused ? "bg-olive text-white" : "border border-rule bg-card"}`}
              >
                {paused ? "Resume" : "Pause"}
              </button>
              <button type="button" onClick={() => go(index + 1)} className="h-12 flex-1 rounded-xl bg-terracotta text-sm font-semibold text-white">
                Next
              </button>
            </div>
            <button type="button" onClick={startOver} className="mt-3 text-sm font-semibold text-olive">
              Start over
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
