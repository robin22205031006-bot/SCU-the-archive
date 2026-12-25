import { useEffect, useRef } from "react";
import {
  createFileRoute,
  isRedirect,
  Navigate,
  Outlet,
  redirect,
  useLocation,
} from "@tanstack/react-router";
import { AuthLoadingFallback } from "@/components/auth-loading-fallback";
import { useOptionalAuth } from "@/context/AuthContext";
import { useSession } from "@/hooks/use-admin";
import type { User } from "@supabase/supabase-js";
import { hasSupabaseConfig, supabase } from "@/integrations/supabase/client";
import {
  clearAuthGuardCache,
  getCachedBanResult,
  getCachedGuardUser,
  seedAuthGuardUser,
  setCachedBanResult,
} from "@/lib/auth-guard-cache";

const AUTH_TIMEOUT_MS = 5_000;
let inflightVerify: Promise<User | null> | null = null;
const inflightBan = new Map<string, Promise<"banned" | "clear" | "error">>();

function isUnitTestMode(): boolean {
  try {
    return typeof import.meta !== "undefined" && import.meta.env?.MODE === "test";
  } catch {
    return false;
  }
}

function withTimeout<T>(p: PromiseLike<T>, ms: number): Promise<T | "__timeout__"> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    Promise.resolve(p).finally(() => {
      if (timer !== undefined) clearTimeout(timer);
    }),
    new Promise<"__timeout__">((r) => {
      timer = setTimeout(() => r("__timeout__"), ms);
    }),
  ]);
}

// Verify active user with Supabase Auth using a short TTL cache and in-flight dedupe
// so route transitions feel instant while still re-verifying periodically.
async function verifyActiveUser(): Promise<User | null> {
  const cached = getCachedGuardUser();
  if (cached) return cached;
  if (inflightVerify) return inflightVerify;
  inflightVerify = (async () => {
    try {
      const result = await withTimeout(supabase.auth.getUser(), AUTH_TIMEOUT_MS);
      if (result === "__timeout__") {
        // Keep the last verified user briefly during a transient mobile network stall.
        return getCachedGuardUser(180_000);
      }
      if (result.error || !result.data?.user) {
        clearAuthGuardCache();
        return null;
      }
      seedAuthGuardUser(result.data.user);
      return result.data.user;
    } finally {
      inflightVerify = null;
    }
  })();
  return inflightVerify;
}

// Check ban status before rendering protected routes; deduplicate concurrent RPCs and cache briefly.
async function checkBanStatus(userId: string): Promise<"banned" | "clear" | "error"> {
  const cached = getCachedBanResult(userId);
  if (cached !== null) return cached ? "banned" : "clear";
  const existing = inflightBan.get(userId);
  if (existing) return existing;
  const run = (async (): Promise<"banned" | "clear" | "error"> => {
    try {
      let ban = await withTimeout(supabase.rpc("is_banned", { _uid: userId }), AUTH_TIMEOUT_MS);
      if (ban === "__timeout__" || ban.error) {
        // Retry once quickly for transient mobile blips before failing closed.
        ban = await withTimeout(supabase.rpc("is_banned", { _uid: userId }), 3_000);
      }
      if (ban === "__timeout__" || ban.error) {
        return "error";
      }
      const banned = Boolean(ban.data);
      setCachedBanResult(userId, banned);
      return banned ? "banned" : "clear";
    } finally {
      inflightBan.delete(userId);
    }
  })();
  inflightBan.set(userId, run);
  return run;
}

function AuthenticatedLayout() {
  // Call all React hooks unconditionally at the top before any conditional returns.
  const location = useLocation();
  const auth = useOptionalAuth();
  const sessionQuery = useSession();
  const refreshedForRef = useRef<string | null>(null);

  const user = auth ? (auth.user ?? sessionQuery.data ?? null) : (sessionQuery.data ?? null);
  const isLoading = auth ? auth.isLoading && !user : sessionQuery.isLoading && !user;
  const backendConfigured = hasSupabaseConfig();
  const skipForTest = !backendConfigured && isUnitTestMode();
  const authLoading = auth?.isLoading ?? false;
  const authUser = auth?.user ?? null;
  const refreshAuth = auth?.refreshAuth;

  useEffect(() => {
    if (authUser) {
      refreshedForRef.current = null;
      return;
    }
    if (!refreshAuth || authLoading || !backendConfigured) return;
    if (refreshedForRef.current === location.pathname) return;
    refreshedForRef.current = location.pathname;
    void refreshAuth();
  }, [authUser, authLoading, refreshAuth, backendConfigured, location.pathname]);

  if (isLoading) {
    return <AuthLoadingFallback />;
  }

  if (!skipForTest && !user) {
    return <Navigate to="/auth" search={{ next: location.pathname }} replace />;
  }

  return <Outlet />;
}

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  pendingComponent: AuthLoadingFallback,
  beforeLoad: async ({ location }) => {
    // Fail closed in dev/prod; allow unconfigured rendering only inside unit tests.
    if (!hasSupabaseConfig()) {
      if (isUnitTestMode()) return;
      throw redirect({ to: "/auth", search: { next: location.pathname } });
    }

    try {
      const user = await verifyActiveUser();
      if (!user) {
        throw redirect({ to: "/auth", search: { next: location.pathname } });
      }
      const status = await checkBanStatus(user.id);
      if (status === "banned") {
        clearAuthGuardCache();
        await withTimeout(supabase.auth.signOut(), 3_000).catch(() => {});
        throw redirect({ to: "/auth", search: { next: location.pathname, banned: "1" } });
      }
      if (status === "error") {
        // Fail closed without deleting the user's session, and signal /auth not to auto-loop back.
        throw redirect({
          to: "/auth",
          search: { next: location.pathname, checkFailed: "1" },
        });
      }
    } catch (err) {
      if (isRedirect(err)) throw err;
      throw redirect({
        to: "/auth",
        search: { next: location.pathname, checkFailed: "1" },
      });
    }
  },
  component: AuthenticatedLayout,
});
