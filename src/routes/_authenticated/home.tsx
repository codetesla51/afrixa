import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  Briefcase,
  Buildings,
  CheckSquare,
  FileText,
  Lightning,
  ShieldCheck,
  Square,
  UserCircle,
  UsersThree,
  Wallet,
} from "@phosphor-icons/react";
import type { ComponentType } from "react";

import { useAuth } from "@/hooks/useAuth";
import { AppShell, ScreenHeader } from "@/components/afrixa/AppShell";
import { OpportunityCard } from "@/components/afrixa/OpportunityCard";
import { initials, OPPORTUNITY_STATS } from "@/lib/afrixa";
import { PostCard } from "@/components/afrixa/PostCard";
import { PostComposer } from "@/components/afrixa/PostComposer";
import { fetchFeed } from "@/lib/social.data";
import { listFeedOpportunities } from "@/lib/opportunities.functions";

export const Route = createFileRoute("/_authenticated/home")({
  head: () => ({
    meta: [
      { title: "Your Afrixa feed - matched opportunities" },
      {
        name: "description",
        content: "See jobs, gigs and freelance projects matched to your skills.",
      },
      { property: "og:title", content: "Your Afrixa feed" },
      {
        property: "og:description",
        content: "Matched opportunities and profile progress in one place.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

type QuickLink = {
  label: string;
  to:
    | "/explore"
    | "/applications"
    | "/talent"
    | "/assessment"
    | "/companies"
    | "/feed"
    | "/proposals"
    | "/gigs"
    | "/contracts"
    | "/wallet";
  Icon: ComponentType<{ size?: number; weight?: "regular" | "fill" | "bold"; className?: string }>;
};

const TALENT_LINKS: QuickLink[] = [
  { label: "Find jobs", to: "/explore", Icon: Briefcase },
  { label: "Gigs", to: "/gigs", Icon: Lightning },
  { label: "Applications", to: "/applications", Icon: FileText },
  { label: "Learn", to: "/assessment", Icon: BookOpen },
  { label: "Companies", to: "/companies", Icon: Buildings },
  { label: "Network", to: "/feed", Icon: UsersThree },
];

const CLIENT_LINKS: QuickLink[] = [
  { label: "Post work", to: "/gigs", Icon: Lightning },
  { label: "Proposals", to: "/proposals", Icon: FileText },
  { label: "Find talent", to: "/talent", Icon: UsersThree },
  { label: "Contracts", to: "/contracts", Icon: Briefcase },
  { label: "Companies", to: "/companies", Icon: Buildings },
  { label: "Network", to: "/feed", Icon: UsersThree },
];

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function money(value: number, currency: string) {
  const amount = new Intl.NumberFormat("en", { maximumFractionDigits: 0 }).format(value);
  return `${currency} ${amount}`;
}

function HomePage() {
  const { profile, user } = useAuth();
  const isClient = profile?.role === "client";

  const { data: opportunities = [], isLoading } = useQuery({
    queryKey: ["opportunities", "feed"],
    queryFn: () => listFeedOpportunities(),
  });
  const { data: posts = [], isLoading: feedLoading } = useQuery({
    queryKey: ["feed", user?.id],
    queryFn: () => fetchFeed({ data: { userId: user?.id } }),
  });

  const featured = opportunities.filter((item) => item.status === "open").slice(0, 4);
  const categoryRows = [
    { key: "job", label: "Jobs" },
    { key: "gig", label: "Gigs" },
    { key: "freelance", label: "Freelance" },
    { key: "internship", label: "Internships" },
    { key: "grant", label: "Grants" },
  ].map((row) => ({
    ...row,
    count: opportunities.filter((item) => item.category === row.key).length,
  }));
  const categoryMax = Math.max(1, ...categoryRows.map((row) => row.count));
  const firstName = profile?.full_name?.trim().split(/\s+/)[0] ?? "there";
  const quickLinks = isClient ? CLIENT_LINKS : TALENT_LINKS;
  const strength = Math.min(100, Math.max(0, profile?.profile_strength ?? 20));
  const currency = profile?.wallet_currency ?? "USD";

  const actions = [
    {
      label: "Add a headline",
      hint: "Tell people what you do in one line.",
      done: Boolean(profile?.headline),
      to: "/profile" as const,
    },
    {
      label: "Set a primary skill",
      hint: "Used to match work to you.",
      done: Boolean(profile?.primary_skill),
      to: "/profile" as const,
    },
    {
      label: "Verify your identity",
      hint: "Unlocks higher paying work.",
      done: Boolean(profile?.verified),
      to: "/verify" as const,
    },
  ];
  const openActions = actions.filter((item) => !item.done).length;

  return (
    <AppShell>
      <ScreenHeader
        title={`${greeting()}, ${firstName}`}
        subtitle={isClient ? "Your hiring workspace this week." : "Your work this week."}
      />

      <main>
        {/* Personal numbers */}
        <section aria-label="Your account" className="grid grid-cols-2 border-b border-border md:grid-cols-4">
          <div className="border-b border-r border-border px-4 py-4 transition-colors hover:bg-muted/50 md:border-b-0 md:px-6">
            <p className="text-[11px] text-muted-foreground">Wallet balance</p>
            <p className="tnum mt-1 text-lg font-medium md:text-xl">
              {money(profile?.wallet_balance ?? 0, currency)}
            </p>
            <Link to="/wallet" className="mt-1 inline-block text-[11px] font-medium text-secondary hover:underline">
              Open wallet
            </Link>
          </div>
          <div className="border-b border-border px-4 py-4 transition-colors hover:bg-muted/50 md:border-b-0 md:border-r md:px-6">
            <p className="text-[11px] text-muted-foreground">
              {isClient ? "Paid to talent" : "Total earned"}
            </p>
            <p className="tnum mt-1 text-lg font-medium md:text-xl">
              {money(profile?.total_earned ?? 0, currency)}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">Lifetime, released from escrow</p>
          </div>
          <div className="border-r border-border px-4 py-4 transition-colors hover:bg-muted/50 md:px-6">
            <p className="text-[11px] text-muted-foreground">Profile strength</p>
            <p className="tnum mt-1 text-lg font-medium md:text-xl">{strength}%</p>
            <div className="mt-2 h-1 w-full bg-muted">
              <div className="h-full bg-secondary" style={{ width: `${strength}%` }} />
            </div>
          </div>
          <div className="px-4 py-4 transition-colors hover:bg-muted/50 md:px-6">
            <p className="text-[11px] text-muted-foreground">Verification</p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold">
              <ShieldCheck
                size={17}
                weight={profile?.verified ? "fill" : "regular"}
                className={profile?.verified ? "text-secondary" : "text-muted-foreground"}
              />
              {profile?.verified ? "Verified" : "Not verified"}
            </p>
            {!profile?.verified ? (
              <Link to="/verify" className="mt-1 inline-block text-[11px] font-medium text-secondary hover:underline">
                Start check
              </Link>
            ) : null}
          </div>
        </section>

        {/* Quick links */}
        <nav
          aria-label="Quick links"
          className="grid grid-cols-3 gap-2 border-b border-border bg-muted/30 px-4 py-3 md:grid-cols-6 md:px-6"
        >
          {quickLinks.map(({ label, to, Icon }) => (
            <Link
              key={label}
              to={to}
              className="group flex flex-col gap-2 rounded-lg border border-border bg-card px-3 py-3 text-xs font-medium transition-colors hover:border-secondary/40 hover:bg-muted/60"
            >
              <Icon
                size={18}
                weight="regular"
                className="text-secondary transition-transform group-hover:-translate-y-0.5"
              />
              <span className="truncate">{label}</span>
            </Link>
          ))}
        </nav>

        <div className="grid min-w-0 md:grid-cols-[minmax(0,1fr)_320px] md:divide-x md:divide-border">
          <div className="min-w-0">
            {!isClient ? (
              <section className="border-b border-border">
                <div className="flex items-baseline justify-between gap-3 px-4 py-4 md:px-6">
                  <h2 className="text-base font-semibold">Open work for you</h2>
                  <Link to="/explore" className="text-xs font-medium text-secondary hover:underline">
                    See all
                  </Link>
                </div>
                <div className="border-t border-border bg-card">
                  {isLoading ? (
                    <p className="px-4 py-6 text-sm text-muted-foreground md:px-6">
                      Loading opportunities…
                    </p>
                  ) : featured.length ? (
                    <div className="divide-y divide-border">
                      {featured.map((item) => (
                        <Link
                          key={item.id}
                          to="/jobs/$id"
                          params={{ id: item.id }}
                          className="flex items-start justify-between gap-4 px-4 py-4 transition-colors hover:bg-muted md:px-6"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{item.title}</p>
                            <p className="mt-0.5 truncate text-xs text-muted-foreground">
                              {[item.company, item.country ?? "Remote", item.job_type]
                                .filter(Boolean)
                                .join(" / ")}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="tnum text-xs font-medium">
                              {item.currency} {item.budget_min ?? item.price_from ?? "-"}
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              {item.escrow_funded ? "Escrow funded" : "Open"}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="px-4 py-6 text-sm text-muted-foreground md:px-6">
                      New roles are on the way. Check the full board.
                    </p>
                  )}
                </div>
              </section>
            ) : (
              <section className="border-b border-border">
                <div className="flex items-baseline justify-between gap-3 px-4 py-4 md:px-6">
                  <h2 className="text-base font-semibold">Hiring workspace</h2>
                  <Link to="/proposals" className="text-xs font-medium text-secondary hover:underline">
                    Open proposals
                  </Link>
                </div>
                <div className="grid border-t border-border sm:grid-cols-2 sm:divide-x sm:divide-border">
                  <Link to="/proposals" className="flex flex-col gap-2 border-b border-border px-4 py-5 transition-colors hover:bg-muted sm:border-b-0 md:px-6">
                    <FileText size={20} className="text-secondary" />
                    <span className="text-sm font-semibold">Review proposals</span>
                    <span className="text-xs leading-relaxed text-muted-foreground">
                      Compare applicants and hire the right person.
                    </span>
                  </Link>
                  <Link to="/contracts" className="flex flex-col gap-2 px-4 py-5 transition-colors hover:bg-muted md:px-6">
                    <ShieldCheck size={20} className="text-secondary" />
                    <span className="text-sm font-semibold">Fund milestones</span>
                    <span className="text-xs leading-relaxed text-muted-foreground">
                      Approve delivery and release payment.
                    </span>
                  </Link>
                </div>
              </section>
            )}

            <section className="border-b border-border px-4 py-5 md:px-6">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-base font-semibold">Work on the board</h2>
                <span className="tnum text-[11px] text-muted-foreground">
                  {opportunities.length} open
                </span>
              </div>
              <ul className="mt-4 space-y-2.5">
                {categoryRows.map((row) => (
                  <li key={row.key} className="flex items-center gap-3">
                    <span className="w-24 shrink-0 text-xs text-muted-foreground">{row.label}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                      <span
                        className="block h-full rounded-full bg-secondary transition-[width] duration-500"
                        style={{ width: `${(row.count / categoryMax) * 100}%` }}
                      />
                    </span>
                    <span className="tnum w-6 shrink-0 text-right text-xs font-medium">
                      {row.count}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <div className="px-4 py-4 md:px-6">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-base font-semibold">Let clients see your work</h2>
                <span className="text-xs text-muted-foreground">Pinned rates</span>
              </div>
              <div className="no-scrollbar mt-3 flex w-full min-w-0 max-w-full gap-3 overflow-x-auto pb-1">
                {featured.length ? (
                  featured.map((item) => (
                    <div key={item.id} className="w-[280px] shrink-0">
                      <OpportunityCard opportunity={item} />
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">No open work to show yet.</p>
                )}
              </div>
            </div>

            <section className="border-t border-border">
              <div className="flex items-baseline justify-between gap-3 px-4 py-4 md:px-6">
                <h2 className="text-base font-semibold">From your network</h2>
                <Link to="/feed" className="text-xs font-medium text-secondary hover:underline">
                  Open network
                </Link>
              </div>
              <div className="space-y-3 border-t border-border bg-muted/30 px-4 py-4 md:px-6">
                <PostComposer />
                {feedLoading ? (
                  <p className="text-sm text-muted-foreground">Loading posts…</p>
                ) : posts.length ? (
                  posts.slice(0, 3).map((post) => <PostCard key={post.id} post={post} />)
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No posts yet. Share an update or connect with people to fill your feed.
                  </p>
                )}
              </div>
            </section>
          </div>

          <aside className="border-t border-border md:border-t-0">
            <section className="border-b border-border px-4 py-5 md:px-6">
              <h2 className="text-sm font-semibold">
                {openActions ? `${openActions} things to finish` : "Profile complete"}
              </h2>
              <ul className="mt-3 divide-y divide-border border-y border-border">
                {actions.map((action) => (
                  <li key={action.label}>
                    <Link
                      to={action.to}
                      className="flex items-start gap-2.5 py-3 transition-colors hover:text-secondary"
                    >
                      {action.done ? (
                        <CheckSquare size={17} weight="fill" className="mt-0.5 shrink-0 text-secondary" />
                      ) : (
                        <Square size={17} className="mt-0.5 shrink-0 text-muted-foreground" />
                      )}
                      <span className="min-w-0">
                        <span
                          className={[
                            "block text-sm",
                            action.done ? "text-muted-foreground line-through" : "font-medium",
                          ].join(" ")}
                        >
                          {action.label}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {action.hint}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <section className="border-b border-border px-4 py-5 md:px-6">
              <div className="flex items-center gap-2">
                <span className="flex size-9 items-center justify-center overflow-hidden rounded-full border border-border bg-muted text-xs font-bold">
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt="" className="size-full object-cover" />
                  ) : (
                    initials(profile?.full_name)
                  )}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{profile?.full_name ?? "Your profile"}</p>
                  <p className="truncate text-xs capitalize text-muted-foreground">
                    {profile?.role ?? "Member"}
                    {profile?.country ? ` / ${profile.country}` : ""}
                  </p>
                </div>
              </div>
              <Link
                to="/profile"
                className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border border-input text-xs font-semibold transition-colors hover:bg-muted"
              >
                <UserCircle size={15} /> Edit profile
              </Link>
            </section>

            <section className="border-b border-border px-4 py-5 md:px-6">
              <h2 className="text-sm font-semibold">Market this week</h2>
              <dl className="mt-3 divide-y divide-border border-y border-border">
                {OPPORTUNITY_STATS.map((stat) => (
                  <div key={stat.key} className="flex items-center justify-between py-2">
                    <dt className="text-xs text-muted-foreground">{stat.label}</dt>
                    <dd className="tnum text-xs font-medium">{stat.value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className="px-4 py-5 md:px-6">
              <Link
                to="/wallet"
                className="flex items-center gap-3 border border-border p-3 transition-colors hover:bg-muted"
              >
                <Wallet size={18} className="shrink-0 text-secondary" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">Fund or withdraw</span>
                  <span className="block text-xs text-muted-foreground">
                    Local currency, escrow protected.
                  </span>
                </span>
              </Link>
            </section>
          </aside>
        </div>
      </main>
    </AppShell>
  );
}
