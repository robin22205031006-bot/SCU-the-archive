import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookMarked, Compass, Heart, Loader2, Settings2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { RoleViewToggle } from "@/components/role-view-switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin, useSession } from "@/hooks/use-admin";
import { useIsManga } from "@/hooks/use-ui-mode";
import { useUiStyle } from "@/lib/ui-style";
import { entitiesQuery } from "@/lib/entities";
import { favorites, onFavoritesChange, removeFavorite, type FavoriteEntry } from "@/lib/favorites";
import { useAmbientAtmosphere, useLoreAtmosphere } from "@/lib/ambient-atmosphere";
import { useUIFeedback } from "@/hooks/use-ui-feedback";
import { onReadingTrackerChange, readAllTrackerEntries } from "@/lib/reading-tracker";
import { MotionCard, MotionPage, MotionSection } from "@/components/app-motion";
import { AdminAccordion } from "@/components/admin-accordion";
import { AdminMainAbility } from "@/components/admin-main-ability";
import { ProfileReadingHub } from "@/components/profile-reading-hub";
import { ProfileArchiveWorlds } from "@/components/profile-archive-worlds";

type ProfileTab = "hub" | "worlds" | "account";
type ProfileSearch = { tab?: ProfileTab | undefined };

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { property: "og:title", content: "Profile & Reading Hub — SCU" },
      {
        property: "og:description",
        content:
          "Track dossier progress, saved characters, reading streaks, matchup notes, and account settings.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Profile & Reading Hub — SCU" },
      {
        name: "description",
        content:
          "Track dossier progress, saved characters, reading streaks, matchup notes, and account settings.",
      },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): ProfileSearch => ({
    tab:
      s["tab"] === "worlds" || s["tab"] === "account" || s["tab"] === "hub"
        ? (s["tab"] as ProfileTab)
        : undefined,
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { tab } = Route.useSearch();
  const activeTab: ProfileTab = tab === "worlds" || tab === "account" ? tab : "hub";
  const navigate = useNavigate({ from: "/profile" });
  const qc = useQueryClient();
  const isManga = useIsManga();
  const uiStyle = useUiStyle();
  const nexus = !isManga && uiStyle === "nexus";
  const { data: user } = useSession();
  const isAdmin = useIsAdmin();

  const { data: charsData, isLoading: charsLoading } = useQuery(entitiesQuery(["character"]));
  const chars = useMemo(() => charsData ?? [], [charsData]);

  const [favs, setFavs] = useState<FavoriteEntry[]>([]);
  const [savedCount, setSavedCount] = useState<number>(
    () => Object.values(readAllTrackerEntries()).filter((e) => e.bookmarked).length,
  );
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [ambientAtmosphere, setAmbientAtmosphere] = useAmbientAtmosphere();
  const loreAtmosphere = useLoreAtmosphere();
  const { triggerFeedback } = useUIFeedback();

  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name, email")
        .eq("id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    setFavs(favorites());
    return onFavoritesChange(() => setFavs(favorites()));
  }, []);

  useEffect(() => {
    return onReadingTrackerChange(() => {
      setSavedCount(Object.values(readAllTrackerEntries()).filter((e) => e.bookmarked).length);
    });
  }, []);

  useEffect(() => {
    setUsername(profile?.display_name ?? "");
  }, [profile?.display_name]);

  const saveUsername = async () => {
    if (!user?.id || busy) return;
    setBusy("name");
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: username.trim() || null })
      .eq("id", user.id);
    setBusy(null);
    if (error) {
      toast.error(
        error.message.includes("duplicate") || error.code === "23505"
          ? "That username is taken."
          : error.message,
      );
      return;
    }
    toast.success("Username updated.");
    qc.invalidateQueries({ queryKey: ["profile"] });
  };

  const changePassword = async () => {
    if (!password || busy) return;
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }
    setBusy("pw");
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(null);
    if (error) {
      toast.error(error.message);
      return;
    }
    setPassword("");
    toast.success("Password updated.");
  };

  const panelClass = isManga
    ? "manga-panel border-[3px] border-foreground bg-card"
    : nexus
      ? "rounded-2xl border border-cyan-400/35 bg-slate-950/85 shadow-[0_0_24px_rgba(56,189,248,0.12)] sm:bg-slate-950/70 sm:backdrop-blur-md"
      : "glass rounded-2xl border border-border/70";

  const setTab = (next: ProfileTab) => {
    void navigate({
      search: (prev: ProfileSearch) => ({
        ...prev,
        tab: next === "hub" ? undefined : next,
      }),
      replace: true,
    });
  };

  const displayName = profile?.display_name?.trim() || user?.email?.split("@")[0] || "Reader";

  return (
    <MotionPage
      as="main"
      className={`mx-auto w-full max-w-5xl px-4 pb-24 sm:px-5 ${isManga ? "pt-8" : "pt-28"}`}
    >
      <MotionSection as="header" className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-accent">
            Personal archive
          </p>
          <h1 className="mt-1 text-3xl font-medium sm:text-4xl">{displayName}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{user?.email ?? "Not signed in."}</p>
        </div>
        <RoleViewToggle />
      </MotionSection>

      {/* Dedicated Profile Hub Tabs */}
      <div
        role="tablist"
        aria-label="Profile sections"
        className={`mt-6 flex flex-wrap gap-2 ${isManga ? "border-b-[3px] border-foreground pb-3" : ""}`}
      >
        {(
          [
            { id: "hub", label: "Reading Hub", icon: BookMarked },
            { id: "worlds", label: "Archive Worlds", icon: Compass },
            { id: "account", label: "Account & Settings", icon: Settings2 },
          ] as const
        ).map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(id)}
              className={
                isManga
                  ? `inline-flex items-center gap-1.5 border-2 border-foreground px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-wider transition ${
                      active
                        ? "bg-foreground text-background shadow-[3px_3px_0_#b91c1c]"
                        : "bg-card text-foreground hover:bg-secondary"
                    }`
                  : `inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition ${
                      active
                        ? "border-accent bg-accent/15 text-foreground"
                        : "border-border text-muted-foreground hover:border-accent/50 hover:text-foreground"
                    }`
              }
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        {activeTab === "hub" && (
          <ProfileReadingHub
            chars={chars}
            isLoading={charsLoading}
            panelClass={panelClass}
            isManga={isManga}
            onJumpToExplore={() => setTab("worlds")}
          />
        )}

        {activeTab === "worlds" && (
          <ProfileArchiveWorlds
            totalChars={chars.length}
            savedCount={savedCount}
            panelClass={panelClass}
          />
        )}

        {activeTab === "account" && (
          <div className="grid max-w-2xl gap-6">
            <MotionSection as="section" delay={0.04} className={`p-5 ${panelClass}`}>
              <h2 className="text-lg">Account</h2>
              <div className="mt-4 grid gap-4">
                <div className="grid gap-1.5">
                  <Label>Username</Label>
                  <div className="flex gap-2">
                    <Input
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Choose a username"
                    />
                    <Button
                      variant="secondary"
                      disabled={
                        busy === "name" || username.trim() === (profile?.display_name ?? "")
                      }
                      onClick={saveUsername}
                    >
                      {busy === "name" ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          Saving…
                        </>
                      ) : (
                        "Save"
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Shown across the app — sign in with this username or your email.
                  </p>
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="profile-new-password">New password</Label>
                  <div className="flex gap-2">
                    <PasswordInput
                      id="profile-new-password"
                      showPassword={showPassword}
                      onShowPasswordChange={setShowPassword}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••"
                      autoComplete="new-password"
                    />
                    <Button
                      variant="secondary"
                      disabled={busy === "pw" || !password}
                      onClick={changePassword}
                    >
                      {busy === "pw" ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          Updating…
                        </>
                      ) : (
                        "Update"
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </MotionSection>

            <MotionSection
              as="section"
              delay={0.08}
              className={`p-5 ${panelClass}`}
              aria-label="Atmosphere and immersion settings"
            >
              <h2 className="text-lg">Settings &amp; Immersion</h2>
              <div className="mt-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <Label htmlFor="profile-ambient-atmosphere">Ambient Atmosphere</Label>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Inject subtle {loreAtmosphere.weatherLabel.toLowerCase()} animations into glass
                    panels based on {loreAtmosphere.locationName}.{" "}
                    <Link to="/map" className="text-accent underline underline-offset-2">
                      Change location on Map
                    </Link>
                  </p>
                </div>
                <Switch
                  id="profile-ambient-atmosphere"
                  aria-label="Ambient Atmosphere"
                  checked={ambientAtmosphere}
                  onCheckedChange={(checked) => {
                    setAmbientAtmosphere(checked);
                    triggerFeedback("switch");
                  }}
                />
              </div>
            </MotionSection>

            {isAdmin && (
              <MotionSection
                as="section"
                delay={0.1}
                className={`p-5 ${panelClass}`}
                aria-label="Admin card customization settings"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg">Admin Card Customization</h2>
                  <Link
                    to="/admin"
                    hash="main-ability"
                    className="text-xs text-accent underline underline-offset-2"
                  >
                    Open in Admin
                  </Link>
                </div>
                <AdminAccordion
                  title="Main Ability & Card Icons (All UIs)"
                  defaultOpen={
                    typeof window !== "undefined" && window.location.hash === "#main-ability"
                  }
                >
                  <AdminMainAbility />
                </AdminAccordion>
              </MotionSection>
            )}

            <MotionSection as="section" delay={0.12} className={`p-5 ${panelClass}`}>
              <h2 className="flex items-center gap-2 text-lg">
                <Heart className="h-4 w-4 text-accent" /> Favorite characters
              </h2>
              {favs.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  No favorites yet — open any character dossier and tap the heart to save them here.
                </p>
              ) : (
                <ul className="mt-3 grid gap-2">
                  {favs.map((f, idx) => (
                    <li key={f.id}>
                      <MotionCard
                        index={idx}
                        interactive
                        className="flex items-center justify-between rounded-lg bg-secondary/50 px-3 py-2 text-sm"
                      >
                        <Link
                          to="/characters"
                          search={{ open: f.id }}
                          className="font-medium hover:text-accent"
                        >
                          {f.name}
                        </Link>
                        <button
                          aria-label={`Remove ${f.name}`}
                          onClick={() => removeFavorite(f.id)}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </MotionCard>
                    </li>
                  ))}
                </ul>
              )}
            </MotionSection>
          </div>
        )}
      </div>
    </MotionPage>
  );
}
