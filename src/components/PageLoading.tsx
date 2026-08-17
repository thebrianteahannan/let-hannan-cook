"use client";

import { useEffect, useState } from "react";

export type LoadingPage =
  | "recipes"
  | "available"
  | "pantry"
  | "shopping"
  | "cooking"
  | "cooked"
  | "vote"
  | "board"
  | "birthday"
  | "join"
  | "admin";

type Shape = "card" | "jar" | "bag" | "pot" | "bowl" | "medal" | "gift";
type Swatch = { rot: number; bg: string; wash: string };
type Theme = {
  waitTitle: string;
  waitHint: string;
  readyTitle?: string;
  readyHint?: string;
  noun: string;
  nounOne: string;
  mark: string;
  steam: boolean;
  shape: Shape;
  ring: [string, string, string];
  cards: Swatch[];
};

const RECIPES: Swatch[] = [
  { rot: 18, bg: "#C24B2A", wash: "#E8A07A" },
  { rot: 78, bg: "#5A6B45", wash: "#C4A05A" },
  { rot: 138, bg: "#C47B2A", wash: "#E8B86D" },
  { rot: 198, bg: "#8A3B32", wash: "#D4A574" },
  { rot: 258, bg: "#6B3A2A", wash: "#D4A574" },
  { rot: 318, bg: "#7A6B45", wash: "#E8D5A3" },
];

const THEMES: Record<LoadingPage, Theme> = {
  recipes: {
    waitTitle: "Setting the table",
    waitHint: "Counting recipes and sources…",
    readyHint: "Matching each one to your pantry…",
    noun: "recipes",
    nounOne: "recipe",
    mark: "cook",
    steam: true,
    shape: "card",
    ring: ["#C24B2A", "#E8A07A", "#C4A05A"],
    cards: RECIPES,
  },
  available: {
    waitTitle: "Checking the cupboards",
    waitHint: "Matching pantry, spices, and garden…",
    noun: "matches",
    nounOne: "match",
    mark: "mix",
    steam: true,
    shape: "bowl",
    ring: ["#5A6B45", "#C4A05A", "#E8A07A"],
    cards: [
      { rot: 30, bg: "#5A6B45", wash: "#C4A05A" },
      { rot: 90, bg: "#C47B2A", wash: "#E8B86D" },
      { rot: 150, bg: "#6B3A2A", wash: "#D4A574" },
      { rot: 210, bg: "#C24B2A", wash: "#E8A07A" },
      { rot: 270, bg: "#7A6B45", wash: "#E8D5A3" },
      { rot: 330, bg: "#8A3B32", wash: "#D4A574" },
    ],
  },
  pantry: {
    waitTitle: "Opening the fridge",
    waitHint: "Food, spices, and the garden…",
    noun: "shelves",
    nounOne: "shelf",
    mark: "stock",
    steam: false,
    shape: "jar",
    ring: ["#C47B2A", "#E8B86D", "#5A6B45"],
    cards: [
      { rot: 20, bg: "#C47B2A", wash: "#E8B86D" },
      { rot: 80, bg: "#5A6B45", wash: "#C4A05A" },
      { rot: 140, bg: "#8A3B32", wash: "#D4A574" },
      { rot: 200, bg: "#6B3A2A", wash: "#E8A07A" },
      { rot: 260, bg: "#7A6B45", wash: "#E8D5A3" },
      { rot: 320, bg: "#C24B2A", wash: "#E8A07A" },
    ],
  },
  shopping: {
    waitTitle: "Making the list",
    waitHint: "Gathering what the house needs…",
    noun: "aisles",
    nounOne: "aisle",
    mark: "list",
    steam: false,
    shape: "bag",
    ring: ["#C24B2A", "#E8A07A", "#C47B2A"],
    cards: [
      { rot: 12, bg: "#C24B2A", wash: "#E8A07A" },
      { rot: 72, bg: "#5A6B45", wash: "#C4A05A" },
      { rot: 132, bg: "#C47B2A", wash: "#E8B86D" },
      { rot: 192, bg: "#6B3A2A", wash: "#D4A574" },
      { rot: 252, bg: "#8A3B32", wash: "#E8A07A" },
      { rot: 312, bg: "#7A6B45", wash: "#E8D5A3" },
    ],
  },
  cooking: {
    waitTitle: "Opening the Menu",
    waitHint: "Interested and On the menu…",
    noun: "pots",
    nounOne: "pot",
    mark: "cook",
    steam: true,
    shape: "pot",
    ring: ["#C24B2A", "#8A3B32", "#C4A05A"],
    cards: [
      { rot: 24, bg: "#C24B2A", wash: "#E8A07A" },
      { rot: 84, bg: "#8A3B32", wash: "#D4A574" },
      { rot: 144, bg: "#C47B2A", wash: "#E8B86D" },
      { rot: 204, bg: "#5A6B45", wash: "#C4A05A" },
      { rot: 264, bg: "#6B3A2A", wash: "#E8A07A" },
      { rot: 324, bg: "#7A6B45", wash: "#E8D5A3" },
    ],
  },
  cooked: {
    waitTitle: "Opening the cooked list",
    waitHint: "What the house has already made…",
    noun: "dishes",
    nounOne: "dish",
    mark: "again",
    steam: false,
    shape: "medal",
    ring: ["#5A6B45", "#C4A05A", "#C47B2A"],
    cards: [
      { rot: 36, bg: "#5A6B45", wash: "#C4A05A" },
      { rot: 96, bg: "#C47B2A", wash: "#E8B86D" },
      { rot: 156, bg: "#C24B2A", wash: "#E8A07A" },
      { rot: 216, bg: "#8A3B32", wash: "#D4A574" },
      { rot: 276, bg: "#7A6B45", wash: "#E8D5A3" },
      { rot: 336, bg: "#6B3A2A", wash: "#E8A07A" },
    ],
  },
  vote: {
    waitTitle: "Shuffling the deck",
    waitHint: "Getting the next cards ready…",
    noun: "cards",
    nounOne: "card",
    mark: "vote",
    steam: false,
    shape: "card",
    ring: ["#C24B2A", "#C4A05A", "#5A6B45"],
    cards: RECIPES,
  },
  board: {
    waitTitle: "Tallying the votes",
    waitHint: "Who liked what this week…",
    noun: "boards",
    nounOne: "board",
    mark: "wins",
    steam: false,
    shape: "medal",
    ring: ["#C47B2A", "#C4A05A", "#C24B2A"],
    cards: [
      { rot: 15, bg: "#C47B2A", wash: "#E8B86D" },
      { rot: 75, bg: "#C24B2A", wash: "#E8A07A" },
      { rot: 135, bg: "#5A6B45", wash: "#C4A05A" },
      { rot: 195, bg: "#8A3B32", wash: "#D4A574" },
      { rot: 255, bg: "#6B3A2A", wash: "#E8A07A" },
      { rot: 315, bg: "#7A6B45", wash: "#E8D5A3" },
    ],
  },
  birthday: {
    waitTitle: "Wrapping the gifts",
    waitHint: "Loading the house wishlist…",
    noun: "wishes",
    nounOne: "wish",
    mark: "wish",
    steam: false,
    shape: "gift",
    ring: ["#C24B2A", "#E8A07A", "#C47B2A"],
    cards: [
      { rot: 22, bg: "#C24B2A", wash: "#E8A07A" },
      { rot: 82, bg: "#C47B2A", wash: "#E8B86D" },
      { rot: 142, bg: "#5A6B45", wash: "#C4A05A" },
      { rot: 202, bg: "#8A3B32", wash: "#D4A574" },
      { rot: 262, bg: "#6B3A2A", wash: "#E8A07A" },
      { rot: 322, bg: "#7A6B45", wash: "#E8D5A3" },
    ],
  },
  join: {
    waitTitle: "Opening the kitchen",
    waitHint: "Finding who can log in…",
    noun: "seats",
    nounOne: "seat",
    mark: "home",
    steam: true,
    shape: "pot",
    ring: ["#5A6B45", "#C4A05A", "#C24B2A"],
    cards: RECIPES,
  },
  admin: {
    waitTitle: "Unlocking the house",
    waitHint: "People, sources, and receipts…",
    noun: "keys",
    nounOne: "key",
    mark: "host",
    steam: false,
    shape: "jar",
    ring: ["#6B3A2A", "#C4A05A", "#C24B2A"],
    cards: RECIPES,
  },
};

function easeOut(t: number) {
  return 1 - (1 - t) ** 3;
}

function useCountUp(target: number | null) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (target == null) return;
    const start = performance.now();
    const span = Math.min(900, 420 + Math.log10(Math.max(target, 1)) * 180);
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / span);
      setValue(Math.round(target * easeOut(t)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return value;
}

function OrbitItem({ shape, card }: { shape: Shape; card: Swatch }) {
  const fill = { background: `linear-gradient(135deg, ${card.bg}, ${card.wash})` };
  if (shape === "jar") {
    return (
      <div className="h-[3.2rem] w-[1.85rem] -translate-x-1/2 -translate-y-1/2">
        <div className="mx-auto h-1.5 w-[1.55rem] rounded-sm bg-ink/25" />
        <div className="mx-auto h-1 w-7 rounded-sm" style={{ background: card.bg }} />
        <div className="h-[2.35rem] overflow-hidden rounded-b-[0.7rem] border border-white/60 shadow-[0_10px_22px_rgba(42,36,31,0.16)]" style={fill} />
      </div>
    );
  }
  if (shape === "bag") {
    return (
      <div className="h-[3.15rem] w-[2.4rem] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-b-[0.55rem] rounded-t-[0.35rem] border border-white/60 shadow-[0_10px_22px_rgba(42,36,31,0.16)]" style={{ background: "#FFFBF4" }}>
        <div className="h-[1.7rem] w-full" style={fill} />
        <div className="mx-auto -mt-1 h-2 w-4 rounded-full border-2 border-rule bg-transparent" />
      </div>
    );
  }
  if (shape === "pot") {
    return (
      <div className="h-[2.6rem] w-[3.1rem] -translate-x-1/2 -translate-y-1/2">
        <div className="mx-auto h-1.5 w-8 rounded-full" style={{ background: card.bg }} />
        <div className="h-[2.1rem] rounded-[1.1rem] border border-white/60 shadow-[0_10px_22px_rgba(42,36,31,0.16)]" style={fill} />
      </div>
    );
  }
  if (shape === "bowl") {
    return (
      <div className="h-[2.2rem] w-[3.05rem] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-b-[1.4rem] rounded-t-[0.45rem] border border-white/60 shadow-[0_10px_22px_rgba(42,36,31,0.16)]" style={fill} />
    );
  }
  if (shape === "medal") {
    return (
      <div className="h-[3.1rem] w-[2.1rem] -translate-x-1/2 -translate-y-1/2">
        <div className="mx-auto h-3 w-0.5" style={{ background: card.wash }} />
        <div className="h-[2.15rem] w-[2.15rem] rounded-full border border-white/60 shadow-[0_10px_22px_rgba(42,36,31,0.16)]" style={fill} />
      </div>
    );
  }
  if (shape === "gift") {
    return (
      <div className="relative h-[2.7rem] w-[2.7rem] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[0.45rem] border border-white/60 shadow-[0_10px_22px_rgba(42,36,31,0.16)]" style={fill}>
        <div className="absolute left-1/2 top-0 h-full w-1 -translate-x-1/2 bg-white/50" />
        <div className="absolute left-0 top-1/2 h-1 w-full -translate-y-1/2 bg-white/50" />
      </div>
    );
  }
  return (
    <article className="h-[3.15rem] w-[2.35rem] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[0.65rem] border border-white/60 shadow-[0_10px_22px_rgba(42,36,31,0.16)]" style={{ background: "#FFFBF4" }}>
      <div className="h-[1.45rem] w-full" style={fill} />
      <div className="space-y-1 px-1.5 pt-1.5">
        <div className="h-0.5 w-full rounded-full bg-rule" />
        <div className="h-0.5 w-2/3 rounded-full bg-rule" />
      </div>
    </article>
  );
}

export function PageLoading({
  page,
  count = null,
  sources,
  chips,
  full = false,
  embed = false,
}: {
  page: LoadingPage;
  count?: number | null;
  sources?: number;
  chips?: { name: string; count: number }[];
  full?: boolean;
  embed?: boolean;
}) {
  const theme = THEMES[page];
  const [show, setShow] = useState(false);
  const shown = useCountUp(show ? count : null);
  const more = chips && sources != null ? Math.max(0, sources - chips.length) : 0;
  const ready = count != null;
  const Tag = embed ? "div" : "main";
  const box = embed ? "min-h-[22rem]" : full ? "min-h-[100dvh]" : "house-nav-h";

  useEffect(() => {
    const t = window.setTimeout(() => setShow(true), embed ? 80 : 150);
    return () => window.clearTimeout(t);
  }, [embed]);

  if (!show) {
    return <Tag className={box} role="status" aria-live="polite" aria-label={theme.waitHint} />;
  }
  const label = ready
    ? `${count.toLocaleString()} ${count === 1 ? theme.nounOne : theme.noun}${sources != null ? ` from ${sources} ${sources === 1 ? "source" : "sources"}` : ""}`
    : theme.waitHint;
  const [r0, r1, r2] = theme.ring;

  return (
    <Tag className={`grid place-items-center overflow-hidden px-4 ${box}`} role="status" aria-live="polite" aria-label={label}>
      <div className="flex w-full max-w-sm flex-col items-center">
        <div className="relative h-[18.5rem] w-[18.5rem]">
          {theme.steam ? (
            <>
              <span className="recipe-load-steam pointer-events-none absolute left-[42%] top-[0.35rem] h-10 w-5 rounded-full bg-white/50 blur-[6px]" />
              <span className="recipe-load-steam pointer-events-none absolute left-[50%] top-[0.1rem] h-12 w-6 rounded-full bg-white/60 blur-[7px]" style={{ animationDelay: "0.7s" }} />
              <span className="recipe-load-steam pointer-events-none absolute left-[57%] top-[0.45rem] h-9 w-4 rounded-full bg-white/40 blur-[6px]" style={{ animationDelay: "1.4s" }} />
            </>
          ) : null}

          <div className="recipe-load-orbit absolute inset-0">
            {theme.cards.map((card) => (
              <div key={card.rot} className="absolute left-1/2 top-1/2 h-0 w-0" style={{ transform: `rotate(${card.rot}deg) translateX(7.35rem)` }}>
                <div style={{ transform: `rotate(${-card.rot}deg)` }}>
                  <div className="recipe-load-face">
                    <OrbitItem shape={theme.shape} card={card} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="recipe-load-plate absolute left-1/2 top-1/2 h-[11.25rem] w-[11.25rem] -translate-x-1/2 -translate-y-1/2">
            <div
              className="absolute inset-0 rounded-full shadow-[0_18px_40px_rgba(42,36,31,0.14)]"
              style={{
                background: "radial-gradient(circle at 50% 42%, #FFFBF4 0%, #F3E6D0 62%, #E4D8C4 100%)",
                boxShadow: `inset 0 0 0 11px ${r0}, inset 0 0 0 14px ${r1}, inset 0 0 0 17px ${r2}, 0 18px 40px rgba(42,36,31,0.14)`,
              }}
            />
            <div
              className="recipe-load-sweep pointer-events-none absolute inset-[10px] rounded-full"
              style={{
                background: `conic-gradient(from 0deg, transparent 0deg, ${r1}f2 26deg, transparent 58deg)`,
                WebkitMask: "radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))",
                mask: "radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 2px))",
              }}
            />
            <div className="absolute inset-0 grid place-items-center text-center">
              <div>
                {ready ? (
                  <>
                    <p className="font-serif text-[2.75rem] leading-none tabular-nums text-terracotta">{shown.toLocaleString()}</p>
                    <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{count === 1 ? theme.nounOne : theme.noun}</p>
                  </>
                ) : (
                  <>
                    <p className="font-serif text-[2.35rem] leading-none text-terracotta">{theme.mark}</p>
                    <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{theme.noun}</p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        <div key={ready ? "ready" : "wait"} className="recipe-load-copy mt-1 w-full text-center">
          {ready && sources != null ? (
            <>
              <p className="font-serif text-2xl leading-tight">
                from {sources} {sources === 1 ? "source" : "sources"}
              </p>
              <p className="mt-1 text-sm text-muted">{theme.readyHint || theme.waitHint}</p>
            </>
          ) : (
            <>
              <p className="font-serif text-2xl leading-tight">{theme.waitTitle}</p>
              <p className="mt-1 text-sm text-muted">{theme.waitHint}</p>
            </>
          )}
        </div>

        {chips?.length ? (
          <ul className="recipe-load-copy mt-4 flex max-w-full flex-wrap justify-center gap-1.5">
            {chips.map((feed) => (
              <li key={feed.name} className="rounded-full border border-rule bg-card px-2.5 py-1 text-[11px] font-semibold capitalize text-ink">
                {feed.name}
                <span className="ml-1 tabular-nums text-muted">{feed.count}</span>
              </li>
            ))}
            {more ? <li className="rounded-full bg-olive/10 px-2.5 py-1 text-[11px] font-semibold text-olive">+{more} more</li> : null}
          </ul>
        ) : null}
      </div>
    </Tag>
  );
}
