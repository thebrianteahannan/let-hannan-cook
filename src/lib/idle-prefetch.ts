import { prefetchCooked } from "@/lib/cooked-cache";
import { prefetchPantry } from "@/lib/pantry-cache";
import { prefetchShopping } from "@/lib/shopping-cache";
import { prefetchVote } from "@/lib/vote-cache";

let started = false;

function wait(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

async function run() {
  const steps = [prefetchVote, prefetchPantry, prefetchCooked, prefetchShopping];
  for (const step of steps) {
    step();
    await wait(800);
  }
}

export function scheduleHousePrefetch() {
  if (typeof window === "undefined" || started) return;
  started = true;
  const start = () => {
    void run();
  };
  if (typeof requestIdleCallback === "function") {
    requestIdleCallback(start, { timeout: 2500 });
  } else {
    window.setTimeout(start, 1500);
  }
}
