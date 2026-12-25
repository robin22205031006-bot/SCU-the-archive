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
import { hasSupabaseConfig, supabase } from "@/integrations/supabase/client";

const AUTH_TIMEOUT_MS = 5_000;
const BAN_CHECK_TTL_MS = 60_000;
let lastBanCheck: { userId: string; checkedAt: number; banned: boolean } | null = null;

function isUnitTestMode(): boolean {
  try {
    return typeof import.meta !== "undefined" && import.meta.env?.MODE === "test";
  } catch {
    return false;
  }
}

function withTimeout<T>(p: PromiseLike<T>, ms: number): Promise<T | "__timeout__"> {
  return Promise.race([
    Promise.resolve(p),
    new Promise<"__timeout__">((r) => setTimeout(() => r("__timeout__"), ms)),
  ]);
}

// Always verify the active user with Supabase Auth instead of blindly trusting local storage.
async function verifyActiveUser() {
  const result = await withTimeout(supabase.auth.getUser(), AUTH_TIMEOUT_MS);
  if (result === "__timeout__") return null;
  if (result.error || !result.data?.user) return null;
  return result.data.user;
}

// Check ban status before rendering protected routes; cache briefly per user to stay fast.
async function isUserBanned(userId: string): Promise<boolean> {
  const now = Date.now();
  if (lastBanCheck?.userId === userId && now - lastBanCheck.checkedAt < BAN_CHECK_TTL_MS) {
    return lastBanCheck.banned;
  }
  const ban = await withTimeout(supabase.rpc("is_banned", { _uid: userId }), AUTH_TIMEOUT_MS);
  if (ban === "__timeout__" || ban.error) {
    // Fail closed without caching so a banned account cannot bypass the guard by interrupting the RPC.
    return true;
  }
  const banned = Boolean(ban.data);
  lastBanCheck = { userId, checkedAt: now, banned };
  return banned;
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
      if (await isUserBanned(user.id)) {
        lastBanCheck = null;
        await supabase.auth.signOut().catch(() => {});
        throw redirect({ to: "/auth", search: { next: location.pathname, banned: "1" } });
      }
    } catch (err) {
      if (isRedirect(err)) throw err;
      throw redirect({ to: "/auth", search: { next: location.pathname } });
    }
  },
  component: AuthenticatedLayout,
});
