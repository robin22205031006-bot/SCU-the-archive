import { useEffect, useRef } from "react";

/**
 * Thin top bar showing how far the reader has scrolled on long pages. Scroll-linked (not an
 * animation), drawn with transform: scaleX in one rAF per scroll, hidden on short pages.
 */
export function ReadingProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = bar.current;
      if (!el) return;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const long = max > window.innerHeight * 0.5;
      el.style.opacity = long ? "1" : "0";
      el.style.transform = `scaleX(${long ? Math.min(1, Math.max(0, window.scrollY / max)) : 0})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onScroll) : null;
    ro?.observe(document.body);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      ro?.disconnect();
    };
  }, []);
  return (
    <div
      ref={bar}
      aria-hidden="true"
      data-testid="reading-progress"
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-accent opacity-0"
      style={{ transform: "scaleX(0)" }}
    />
  );
}
