import { startTransition, useCallback, useEffect, useRef, useState } from "react";

/**
 * Renders a long list in slices so a tap that changes it (filter chip, search, route change)
 * only mounts and unmounts the first slice. The rest is added in transitions as the sentinel
 * nears the viewport, so every item stays reachable by scrolling and nothing is dropped.
 * Without IntersectionObserver (tests, very old browsers) the whole list renders at once.
 */
export function useProgressiveList<T>(
  items: readonly T[],
  {
    initial = 24,
    step = 24,
    resetKey,
  }: { initial?: number; step?: number; resetKey?: unknown } = {},
): { visible: readonly T[]; sentinelRef: (el: HTMLElement | null) => void; done: boolean } {
  const supported = typeof window !== "undefined" && typeof IntersectionObserver === "function";
  const [count, setCount] = useState(initial);
  const lastReset = useRef(resetKey);
  if (lastReset.current !== resetKey) {
    lastReset.current = resetKey;
    if (count !== initial) setCount(initial);
  }
  const [node, setNode] = useState<HTMLElement | null>(null);
  const total = items.length;
  const shown = supported ? Math.min(count, total) : total;
  const done = shown >= total;

  useEffect(() => {
    if (!node || done || !supported) return;
    // A fresh observer reports the sentinel's current state at once, so after each slice it
    // keeps growing while the sentinel is still within reach.
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          startTransition(() => setCount((c) => Math.min(c + step, total)));
        }
      },
      { rootMargin: "900px 0px" },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [node, done, supported, step, total, shown]);

  const sentinelRef = useCallback((el: HTMLElement | null) => setNode(el), []);
  return { visible: done ? items : items.slice(0, shown), sentinelRef, done };
}
