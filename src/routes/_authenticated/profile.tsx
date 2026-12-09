import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Bell,
  Camera,
  Certificate,
  CreditCard,
  Gear,
  Plus,
  ShieldCheck,
  SignOut,
  Users,
  Wallet,
} from "@phosphor-icons/react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import {
  addPortfolioItem as addPortfolioItemFn,
  escrowBalance as escrowBalanceFn,
  listAssessments,
  listPortfolio,
  setDiscoverable as setDiscoverableFn,
  updateAvatar,
} from "@/lib/workspace.functions";
import { AppShell, ScreenHeader } from "@/components/afrixa/AppShell";
import { useAuth } from "@/hooks/useAuth";
import { uploadUserFile } from "@/lib/uploads";
import { initials, money } from "@/lib/afrixa";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ProfileDossierEditor } from "@/components/afrixa/ProfileDossierEditor";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "Profile - Afrixa" },
      {
        name: "description",
        content: "Review your Afrixa profile, portfolio, skills verification and account progress.",
      },
      { property: "og:title", content: "Profile - Afrixa" },
      {
        property: "og:description",
        content: "Afrixa profile, portfolio and verified work reputation in one place.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { profile, user, signOut, refreshProfile } = useAuth();
  const queryClient = useQueryClient();
  const avatarInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [newItem, setNewItem] = useState({ title: "", category: "" });

  const discoverable = (profile as { discoverable?: boolean } | null)?.discoverable ?? true;

  const { data: escrowBalance = 0 } = useQuery({
    queryKey: ["escrow-balance", user?.id],
    enabled: Boolean(user?.id),
    queryFn: () => escrowBalanceFn(),
  });

  async function onAvatarPicked(file: File | undefined) {
    if (!file || !user) return;
    if (!file.type.startsWith("image/")) return void toast.error("Please choose an image file");
    if (file.size > 5 * 1024 * 1024) return void toast.error("Photo must be under 5MB");
    setBusy(true);
    try {
      const url = await uploadUserFile("avatars", user.id, file);
      await updateAvatar({ data: { avatarUrl: url } });
      refreshProfile();
      toast.success("Profile photo updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  async function toggleDiscoverable(next: boolean) {
    if (!user) return;
    try {
      await setDiscoverableFn({ data: { discoverable: next } });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update visibility");
      return;
    }
    refreshProfile();
    toast.success(next ? "You are visible to clients" : "Hidden from talent search");
  }

  async function addPortfolioItem() {
    if (!user || !newItem.title.trim()) return;
    setBusy(true);
    try {
      await addPortfolioItemFn({
        data: { title: newItem.title.trim(), category: newItem.category.trim() || null },
      });
      setNewItem({ title: "", category: "" });
      await queryClient.invalidateQueries({ queryKey: ["portfolio", user.id] });
      toast.success("Portfolio item added");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save item");
    } finally {
      setBusy(false);
    }
  }

  const { data: portfolio = [] } = useQuery({
    queryKey: ["portfolio", user?.id],
    enabled: Boolean(user?.id),
    queryFn: () => listPortfolio(),
  });

  const { data: assessments = [] } = useQuery({
    queryKey: ["assessments", user?.id],
    enabled: Boolean(user?.id),
    queryFn: () => listAssessments(),
  });

  const latestAssessment = assessments[0];
  const profileStrength = profile?.profile_strength ?? 0;

  return (
    <AppShell>
      <ScreenHeader
        title="Profile"
        subtitle={profile?.role === "client" ? "Hiring account" : "Talent account"}
        action={
          <Link
            to="/payment-setup"
            aria-label="Payment settings"
            className="flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-card text-foreground transition-colors hover:bg-muted/40"
          >
            <Gear size={17} />
          </Link>
        }
      />

      <main className="px-4 py-5 md:px-8 md:py-8">
        <div className="mx-auto w-full max-w-6xl space-y-6">
          <section className="overflow-hidden rounded-lg border border-border bg-card">
            <div className="border-b border-border bg-primary px-5 py-6 text-primary-foreground md:px-7 md:py-7">
              <div className="flex flex-col gap-5 md:flex-row md:items-start">
                <button
                  type="button"
                  onClick={() => avatarInput.current?.click()}
                  disabled={busy}
                  aria-label="Change profile photo"
                  className="group relative size-20 shrink-0 overflow-hidden rounded-xl border border-primary-foreground/20 bg-primary-foreground/10 md:size-24"
                >
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt="Profile photo" className="size-full object-cover" />
                  ) : (
                    <span className="flex size-full items-center justify-center text-2xl font-bold">
                      {initials(profile?.full_name)}
                    </span>
                  )}
                  <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-black/35 py-1.5 text-[11px] font-medium text-primary-foreground">
                    <Camera size={13} weight="bold" />
                    <span className="hidden sm:inline">Change</span>
                  </span>
                </button>
                <input
                  ref={avatarInput}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(event) => void onAvatarPicked(event.target.files?.[0])}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-primary-foreground/75">
                    <span className="font-medium capitalize text-primary-foreground">{profile?.role ?? "member"}</span>
                    {profile?.country ? (
                      <>
                        <span aria-hidden>/</span>
                        <span>{profile.country}</span>
                      </>
                    ) : null}
                    {profile?.verified ? (
                      <>
                        <span aria-hidden>/</span>
                        <span className="inline-flex items-center gap-1 font-medium text-primary-foreground">
                          <ShieldCheck size={13} weight="fill" /> Verified
                        </span>
                      </>
                    ) : null}
                  </div>

                  <h2 className="mt-2 truncate text-2xl font-bold tracking-tight md:text-3xl">
                    {profile?.full_name ?? "Afrixa member"}
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-primary-foreground/80 md:text-base">
                    {profile?.headline ?? profile?.business_name ?? "Add a headline so clients know what you do."}
                  </p>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    {user ? (
                      <Link
                        to="/talent/$id"
                        params={{ id: user.id }}
                        className="inline-flex items-center gap-2 rounded-md border border-primary-foreground/20 bg-primary-foreground/5 px-3 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-foreground/10"
                      >
                        View public profile <ArrowRight size={14} />
                      </Link>
                    ) : null}
                    {!profile?.verified ? (
                      <Link
                        to="/verify"
                        className="inline-flex items-center gap-2 rounded-md bg-gold px-3 py-2 text-sm font-medium text-gold-foreground transition-colors hover:bg-gold/90"
                      >
                        <ShieldCheck size={15} /> Get verified
                      </Link>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid gap-0 border-b border-border md:grid-cols-3 md:divide-x md:divide-border">
              <StatBlock label="Profile strength" value={`${profileStrength}%`}>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
                  <div className="h-full bg-secondary transition-[width] duration-200" style={{ width: `${profileStrength}%` }} />
                </div>
              </StatBlock>
              <StatBlock label="In escrow" value={money(escrowBalance)} />
              <StatBlock label="Total earned" value={money(profile?.total_earned ?? 0)} />
            </div>

            {profile?.bio ? (
              <div className="px-5 py-5 md:px-7">
                <p className="text-xs font-medium text-muted-foreground">About</p>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-foreground">{profile.bio}</p>
              </div>
            ) : null}
          </section>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:items-start">
            <div className="space-y-6">
              {profile?.role === "client" ? null : (
                <ProfileDossierEditor
                  userId={user!.id}
                  hourlyRate={profile?.hourly_rate ?? null}
                  onRateSaved={refreshProfile}
                />
              )}

              <section className="rounded-lg border border-border bg-card">
                <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
                  <div>
                    <h2 className="text-base font-semibold tracking-tight text-foreground">Portfolio</h2>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      Work samples clients can scan quickly.
                    </p>
                  </div>
                  <span className="tnum text-sm text-muted-foreground">{portfolio.length}</span>
                </div>

                <div className="divide-y divide-border">
                  {portfolio.length > 0 ? (
                    portfolio.map((item) => (
                      <article key={item.id} className="flex items-start justify-between gap-4 px-5 py-4">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-medium text-foreground">{item.title}</h3>
                          <p className="mt-1 text-sm text-muted-foreground">{item.category ?? "Portfolio item"}</p>
                        </div>
                      </article>
                    ))
                  ) : (
                    <p className="px-5 py-8 text-sm leading-relaxed text-muted-foreground">
                      No portfolio items yet. Add a project title and category to show your work.
                    </p>
                  )}
                </div>

                <div className="border-t border-border px-5 py-4">
                  <div className="grid gap-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto]">
                    <Input
                      value={newItem.title}
                      onChange={(event) => setNewItem((prev) => ({ ...prev, title: event.target.value }))}
                      placeholder="Project title"
                      className="h-11 rounded-md bg-background"
                    />
                    <Input
                      value={newItem.category}
                      onChange={(event) =>
                        setNewItem((prev) => ({ ...prev, category: event.target.value }))
                      }
                      placeholder="Category (optional)"
                      className="h-11 rounded-md bg-background"
                    />
                    <Button
                      className="h-11 rounded-md px-4"
                      disabled={busy || !newItem.title.trim()}
                      onClick={() => void addPortfolioItem()}
                    >
                      <Plus size={16} /> Add item
                    </Button>
                  </div>
                </div>
              </section>
            </div>

            <div className="space-y-6">
              <section className="rounded-lg border border-border bg-card">
                <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
                  <div>
                    <h2 className="text-base font-semibold tracking-tight text-foreground">Skills assessment</h2>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {latestAssessment
                        ? `${latestAssessment.level} / ${latestAssessment.score}%`
                        : "Earn a visible skills badge on your profile."}
                    </p>
                  </div>
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                    <Certificate size={18} />
                  </span>
                </div>
                <div className="px-5 py-4">
                  {latestAssessment ? (
                    <div className="space-y-3">
                      {assessments.slice(0, 3).map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-4 text-sm">
                          <span className="truncate text-foreground">{item.skill}</span>
                          <span className="tnum text-muted-foreground">{item.score}%</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      No assessment yet. A completed score helps clients trust your skills faster.
                    </p>
                  )}
                  <Button asChild variant="outline" className="mt-4 h-10 w-full rounded-md bg-background">
                    <Link to="/assessment">{latestAssessment ? "View assessment" : "Take assessment"}</Link>
                  </Button>
                </div>
              </section>

              <section className="rounded-lg border border-border bg-card px-5 py-4">
                <div className="flex items-start gap-3">
                  <span className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md ${profile?.verified ? "bg-secondary/10 text-secondary" : "bg-muted text-foreground"}`}>
                    <ShieldCheck size={18} weight={profile?.verified ? "fill" : "regular"} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base font-semibold tracking-tight text-foreground">Verification</h2>
                    {profile?.verified ? (
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        Your identity is verified. Your badge is visible on your profile.
                      </p>
                    ) : (
                      <>
                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                          Verified members get more replies and build trust faster.
                        </p>
                        <Button asChild className="mt-4 h-10 rounded-md px-4">
                          <Link to="/verify">Verify identity</Link>
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </section>

              {profile?.role === "client" ? (
                <section className="rounded-lg border border-border bg-card">
                  <div className="border-b border-border px-5 py-4">
                    <h2 className="text-base font-semibold tracking-tight text-foreground">Hiring tools</h2>
                  </div>
                  <div className="divide-y divide-border">
                    <QuickLink to="/proposals" icon={<Certificate size={18} />} label="Proposals" />
                    <QuickLink to="/talent" icon={<Users size={18} />} label="Find talent" />
                  </div>
                </section>
              ) : (
                <section className="rounded-lg border border-border bg-card px-5 py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold tracking-tight text-foreground">Discoverable</h2>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        Let clients find you in talent search.
                      </p>
                    </div>
                    <Switch
                      checked={discoverable}
                      onCheckedChange={(next) => void toggleDiscoverable(next)}
                    />
                  </div>
                </section>
              )}

              <section className="rounded-lg border border-border bg-card">
                <div className="border-b border-border px-5 py-4">
                  <h2 className="text-base font-semibold tracking-tight text-foreground">Account</h2>
                </div>
                <div className="divide-y divide-border">
                  <QuickLink to="/wallet" icon={<Wallet size={18} />} label="Wallet and escrows" />
                  <QuickLink to="/payment-setup" icon={<CreditCard size={18} />} label="Payout methods" />
                  <QuickLink to="/notifications" icon={<Bell size={18} />} label="Notifications" />
                </div>
              </section>

              <Button
                variant="outline"
                className="h-11 w-full rounded-md bg-card justify-center"
                onClick={() => signOut()}
              >
                <SignOut size={16} /> Sign out
              </Button>
            </div>
          </div>
        </div>
      </main>
    </AppShell>
  );
}

function StatBlock({
  label,
  value,
  children,
}: {
  label: string;
  value: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="px-5 py-4 md:px-6">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-2 tnum text-2xl font-semibold tracking-tight text-foreground">{value}</p>
      {children}
    </div>
  );
}

function QuickLink({
  to,
  icon,
  label,
}: {
  to: "/wallet" | "/payment-setup" | "/notifications" | "/proposals" | "/talent";
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <Link
      to={to}
      className="flex items-center gap-3 px-5 py-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted/30"
    >
      <span className="text-muted-foreground">{icon}</span>
      <span className="min-w-0 flex-1">{label}</span>
      <ArrowRight size={15} className="shrink-0 text-muted-foreground" />
    </Link>
  );
}
