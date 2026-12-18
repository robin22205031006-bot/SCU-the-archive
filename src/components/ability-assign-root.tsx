import { lazy, Suspense, useEffect, useState } from "react";
import { useIsStaff } from "@/hooks/use-admin";
import { ABILITY_ASSIGN_EVENT, type AbilityAssignRequest } from "@/lib/ability-assign-open";

const AbilityAssignDialog = lazy(() =>
  import("@/components/ability-assign-dialog").then((m) => ({ default: m.AbilityAssignDialog })),
);

/**
 * Root listener for openAbilityAssign: staff only (effective roles, so reader view hides it),
 * the dialog chunk loads on the first request.
 */
export function AbilityAssignRoot() {
  const staff = useIsStaff();
  const [req, setReq] = useState<AbilityAssignRequest | null>(null);
  const [open, setOpen] = useState(false);
  const [nonce, setNonce] = useState(0);
  useEffect(() => {
    const on = (e: Event) => {
      const detail = (e as CustomEvent<AbilityAssignRequest>).detail;
      if (!detail?.ability) return;
      setReq(detail);
      setNonce((n) => n + 1);
      setOpen(true);
    };
    window.addEventListener(ABILITY_ASSIGN_EVENT, on);
    return () => window.removeEventListener(ABILITY_ASSIGN_EVENT, on);
  }, []);
  if (!staff || !req) return null;
  return (
    <Suspense fallback={null}>
      <AbilityAssignDialog key={nonce} request={req} open={open} onOpenChange={setOpen} />
    </Suspense>
  );
}
