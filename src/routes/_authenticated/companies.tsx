import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Buildings, MagnifyingGlass, MapPin, Plus } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell, ScreenHeader } from "@/components/afrixa/AppShell";
import { CompanyForm } from "@/components/afrixa/CompanyForm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { initials } from "@/lib/afrixa";
import { createCompany, fetchCompanies, fetchMyCompany, type CompanyInput } from "@/lib/companies.data";

export const Route = createFileRoute("/_authenticated/companies")({
  head: () => ({
    meta: [
      { title: "Company directory - Afrixa" },
      {
        name: "description",
        content: "Browse companies hiring on Afrixa by industry and location, and open their pages to see live roles.",
      },
      { property: "og:title", content: "Company directory - Afrixa" },
      { property: "og:description", content: "Discover African companies hiring talent on Afrixa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CompanyDirectory,
});

function CompanyDirectory() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [term, setTerm] = useState("");
  const [creating, setCreating] = useState(false);

  const { data: companies = [], isLoading } = useQuery({
    queryKey: ["companies"],
    queryFn: () => fetchCompanies(),
  });

  const { data: myCompany } = useQuery({
    queryKey: ["my-company", user?.id],
    enabled: Boolean(user?.id),
    queryFn: () => fetchMyCompany(),
  });

  const create = useMutation({
    mutationFn: (input: CompanyInput) => createCompany({ data: input }),
    onSuccess: async (company) => {
      toast.success("Company page created");
      setCreating(false);
      await queryClient.invalidateQueries({ queryKey: ["companies"] });
      await queryClient.invalidateQueries({ queryKey: ["my-company", user?.id] });
      void company;
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not create page"),
  });

  const query = term.trim().toLowerCase();
  const results = query
    ? companies.filter((company) =>
        [company.name, company.industry, company.location, company.tagline]
          .filter(Boolean)
          .some((value) => value!.toLowerCase().includes(query)),
      )
    : companies;

  const industryCount = new Set(companies.map((company) => company.industry).filter(Boolean)).size;
  const locationCount = new Set(companies.map((company) => company.location).filter(Boolean)).size;

  return (
    <AppShell>
      <ScreenHeader title="" back />
      <main className="mx-auto w-full max-w-[1100px] px-4 py-5 pb-10 md:px-8 md:py-8">
        <div className="flex flex-col gap-4 border-b border-border pb-5 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
              Companies hiring talent
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Browse teams by industry and location, then open a company page to see open roles.
            </p>
          </div>
          {!myCompany && !creating ? (
            <Button variant="outline" className="h-10 gap-2 rounded-md self-start" onClick={() => setCreating(true)}>
              <Plus size={16} /> Create company page
            </Button>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-4 border-b border-border py-4 sm:grid-cols-3">
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">Companies</p>
            <p className="mt-1 font-mono text-lg font-medium tnum text-foreground">
              {isLoading ? "-" : companies.length}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">Industries</p>
            <p className="mt-1 font-mono text-lg font-medium tnum text-foreground">
              {isLoading ? "-" : industryCount}
            </p>
          </div>
          <div className="min-w-0 col-span-2 sm:col-span-1">
            <p className="text-[11px] text-muted-foreground">Locations</p>
            <p className="mt-1 font-mono text-lg font-medium tnum text-foreground">
              {isLoading ? "-" : locationCount}
            </p>
          </div>
        </div>

        <div className="sticky top-[57px] z-10 -mx-4 border-b border-border bg-background px-4 py-3 md:top-[73px] md:-mx-8 md:px-8">
          <div className="relative max-w-xl">
            <MagnifyingGlass size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="Search company, industry, or city"
              className="h-11 rounded-md bg-card pl-10"
              aria-label="Search companies"
            />
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">
            {isLoading ? "Loading directory…" : `${results.length} result${results.length === 1 ? "" : "s"}`}
          </p>
        </div>

        <div className="mt-5 space-y-4">
          {myCompany ? (
            <Link
              to="/companies/$slug"
              params={{ slug: myCompany.slug }}
              className="flex items-center justify-between gap-4 rounded-lg border border-border bg-card p-4 transition-colors hover:bg-muted/30"
            >
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground">Your company page</p>
                <p className="mt-1 truncate text-sm font-semibold text-foreground">{myCompany.name}</p>
                <p className="mt-1 truncate text-xs text-muted-foreground">
                  {myCompany.industry ?? "Company"}{myCompany.location ? ` / ${myCompany.location}` : ""}
                </p>
              </div>
              <span className="shrink-0 text-xs font-medium text-primary">Manage</span>
            </Link>
          ) : creating && user ? (
            <section className="rounded-lg border border-border bg-card p-4 md:p-5">
              <div className="mb-4 border-b border-border pb-4">
                <h2 className="text-sm font-semibold tracking-tight text-foreground">Create your company page</h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Add the details clients and talent will see on your public company profile.
                </p>
              </div>
              <CompanyForm
                userId={user.id}
                saving={create.isPending}
                onSubmit={(input) => create.mutate(input)}
                onCancel={() => setCreating(false)}
              />
            </section>
          ) : null}

          {isLoading ? (
            <div className="rounded-lg border border-border bg-card px-4 py-8">
              <p className="text-sm text-muted-foreground">Loading companies…</p>
            </div>
          ) : results.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((company) => (
                <Link
                  key={company.id}
                  to="/companies/$slug"
                  params={{ slug: company.slug }}
                  className="group flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-card transition-colors hover:bg-muted/30"
                >
                  {company.cover_url ? (
                    <img src={company.cover_url} alt={`${company.name} cover`} className="h-24 w-full object-cover" />
                  ) : (
                    <div className="h-24 w-full bg-muted/60" />
                  )}
                  <div className="flex min-w-0 flex-1 items-start gap-3 p-4">
                    {company.logo_url ? (
                      <img
                        src={company.logo_url}
                        alt={`${company.name} logo`}
                        className="-mt-9 size-12 shrink-0 rounded-md border border-border bg-card object-cover"
                      />
                    ) : (
                      <span className="-mt-9 flex size-12 shrink-0 items-center justify-center rounded-md border border-border bg-card text-sm font-semibold text-foreground">
                        {initials(company.name)}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-sm font-semibold tracking-tight text-foreground">{company.name}</h2>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {company.tagline ?? company.industry ?? "Company on Afrixa"}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                        <span className="inline-flex min-w-0 items-center gap-1">
                          <MapPin size={12} className="shrink-0" />
                          <span className="truncate">{company.location ?? "Africa"}</span>
                        </span>
                        {company.company_size ? (
                          <span className="font-mono tnum">{company.company_size} people</span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-border bg-card px-6 py-10 text-center">
              <div className="mx-auto flex size-11 items-center justify-center rounded-md border border-border bg-background text-muted-foreground">
                <Buildings size={20} />
              </div>
              <p className="mt-4 text-sm font-medium text-foreground">No company matches that search</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Try a company name, industry, or city.
              </p>
            </div>
          )}
        </div>
      </main>
    </AppShell>
  );
}
