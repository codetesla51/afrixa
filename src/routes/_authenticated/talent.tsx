import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { MagnifyingGlass, ShieldCheck } from "@phosphor-icons/react";
import { useState } from "react";

import { listTalentDirectory } from "@/lib/workspace.functions";
import { AppShell, ScreenHeader } from "@/components/afrixa/AppShell";
import { initials } from "@/lib/afrixa";
import { Input } from "@/components/ui/input";

type TalentRow = {
  id: string;
  full_name: string;
  headline: string | null;
  country: string | null;
  primary_skill: string | null;
  avatar_url: string | null;
  verified: boolean;
  hourly_rate: number | null;
  profile_strength: number;
};

export const Route = createFileRoute("/_authenticated/talent")({
  head: () => ({
    meta: [
      { title: "Find talent - Afrixa" },
      {
        name: "description",
        content: "Browse verified African talent on Afrixa by skill, country and assessment level.",
      },
      { property: "og:title", content: "Find talent - Afrixa" },
      { property: "og:description", content: "Discover vetted freelancers and specialists ready to hire on Afrixa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TalentDirectory,
});

function TalentDirectory() {
  const [term, setTerm] = useState("");
  const isLegacyProfilePath = useRouterState({
    select: (state) => state.location.pathname.startsWith("/talent/"),
  });

  const { data: talent = [], isLoading } = useQuery({
    queryKey: ["talent-directory"],
    enabled: !isLegacyProfilePath,
    queryFn: () => listTalentDirectory() as Promise<TalentRow[]>,
  });

  if (isLegacyProfilePath) return <Outlet />;

  const query = term.trim().toLowerCase();
  const results = query
    ? talent.filter((person) =>
        [person.full_name, person.headline, person.primary_skill, person.country]
          .filter(Boolean)
          .some((value) => value!.toLowerCase().includes(query)),
      )
    : talent;

  const verifiedCount = talent.filter((person) => person.verified).length;
  const countryCount = new Set(talent.map((person) => person.country).filter(Boolean)).size;

  return (
    <AppShell>
      <ScreenHeader title="" back />
      <main className="mx-auto w-full max-w-[1100px] px-4 py-5 pb-10 md:px-8 md:py-8">
        <div className="border-b border-border pb-5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
            Talent across Africa
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Find specialists by skill, name, or country and open a profile to learn more.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-4 border-b border-border py-4 sm:grid-cols-3">
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">Profiles</p>
            <p className="mt-1 font-mono text-lg font-medium tnum text-foreground">
              {isLoading ? "-" : talent.length}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">Verified</p>
            <p className="mt-1 font-mono text-lg font-medium tnum text-foreground">
              {isLoading ? "-" : verifiedCount}
            </p>
          </div>
          <div className="min-w-0 col-span-2 sm:col-span-1">
            <p className="text-[11px] text-muted-foreground">Countries</p>
            <p className="mt-1 font-mono text-lg font-medium tnum text-foreground">
              {isLoading ? "-" : countryCount}
            </p>
          </div>
        </div>

        <div className="sticky top-[57px] z-10 -mx-4 border-b border-border bg-background px-4 py-3 md:top-[73px] md:-mx-8 md:px-8">
          <div className="relative max-w-xl">
            <MagnifyingGlass size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="Search skill, name, or country"
              className="h-11 rounded-md bg-card pl-10"
              aria-label="Search talent"
            />
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">
            {isLoading ? "Loading directory…" : `${results.length} result${results.length === 1 ? "" : "s"}`}
          </p>
        </div>

        <div className="mt-5">
          {isLoading ? (
            <div className="rounded-lg border border-border bg-card px-4 py-8">
              <p className="text-sm text-muted-foreground">Loading talent…</p>
            </div>
          ) : results.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((person) => (
                <Link
                  key={person.id}
                  to="/talent/$id"
                  params={{ id: person.id }}
                  className="group block rounded-lg border border-border bg-card p-4 transition-colors hover:bg-muted/30"
                >
                  <div className="flex items-start gap-3">
                    {person.avatar_url ? (
                      <img
                        src={person.avatar_url}
                        alt={person.full_name}
                        className="size-12 shrink-0 rounded-md border border-border object-cover"
                      />
                    ) : (
                      <span className="flex size-12 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-sm font-semibold text-foreground">
                        {initials(person.full_name)}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="truncate text-sm font-semibold tracking-tight text-foreground">
                            {person.full_name || "Afrixa talent"}
                          </h2>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {person.headline ?? person.primary_skill ?? "Talent"}
                          </p>
                        </div>
                        {person.verified ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-[10px] font-medium text-secondary">
                            <ShieldCheck size={12} weight="fill" />
                            Verified
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 border-t border-border pt-3">
                    <div className="flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-xs text-muted-foreground">
                          {person.country ?? "Africa"}
                          {person.primary_skill ? ` / ${person.primary_skill}` : ""}
                        </p>
                      </div>
                      <p className="shrink-0 font-mono text-xs tnum text-foreground">
                        {person.hourly_rate ? `$${person.hourly_rate}/hr` : "Rate on request"}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-border bg-card px-6 py-10 text-center">
              <p className="text-sm font-medium text-foreground">No talent matches that search</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Try a skill, a name, or a country.
              </p>
            </div>
          )}
        </div>
      </main>
    </AppShell>
  );
}
