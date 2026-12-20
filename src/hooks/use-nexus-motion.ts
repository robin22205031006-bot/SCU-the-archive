import { useSyncExternalStore } from "react";
import { useAnimationsEnabled } from "@/lib/animations";
import { useLightweightMode } from "@/lib/lightweight-mode";

const subscribe = (notify: () => void) => {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};
export function useNexusMotion() {
  const enabled = useAnimationsEnabled();
  const [lightweight] = useLightweightMode();
  const reduced = useSyncExternalStore(
    subscribe,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true,
  );
  return enabled && !reduced && !lightweight;
}
