import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Briefcase, Buildings, Globe, MapPin, PencilSimple, UsersThree } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell, ScreenHeader } from "@/components/afrixa/AppShell";
import { CompanyForm } from "@/components/afrixa/CompanyForm";
import { OpportunityCard } from "@/components/afrixa/OpportunityCard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { initials } from "@/lib/afrixa";
import {
  fetchCompanyBySlug,
  fetchCompanyJobs,
  updateCompany,
  type Company,
  type CompanyInput,
} from "@/lib/companies.data";

export const Route = createFileRoute("/_authenticated/companies/$slug")({
  head: () => ({
    meta: [
      { title: "Company page - Afrixa" },
      {
        name: "description",
        content: "See a company's story, industry, location and every open role they are hiring for on Afrixa.",
      },
      { property: "og:title", content: "Company page - Afrixa" },
      { property: "og:description", content: "Company profile and open roles on Afrixa." },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CompanyPage,
});

function CompanyPage() {
  const { slug } = Route.useParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);

  const { data: company, isLoading } = useQuery({
    queryKey: ["company", slug],
    queryFn: () => fetchCompanyBySlug({ data: { slug } }),
  });

  const { data: jobs = [] } = useQuery({
    queryKey: ["company-jobs", company?.id],
    enabled: Boolean(company),
    queryFn: () => fetchCompanyJobs({ data: { companyId: (company as Company).id, companyName: (company as Company).name } }),
  });

  const save = useMutation({
    mutationFn: (input: CompanyInput) => updateCompany({ data: { id: (company as Company).id, data: input } }),
    onSuccess: async (updated) => {
      toast.success("Company page updated");
      setEditing(false);
      await queryClient.invalidateQueries({ queryKey: ["companies"] });
      await queryClient.invalidateQueries({ queryKey: ["company", updated.slug] });
      await queryClient.invalidateQueries({ queryKey: ["my-company", user?.id] });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not save changes"),
  });

  if (isLoading) {
    return (
      <AppShell>
        <ScreenHeader title="Company" back />
        <main className="mx-auto w-full max-w-[1100px] px-4 py-8 md:px-8">
          <p className="text-sm text-muted-foreground">Loading company…</p>
        </main>
      </AppShell>
    );
  }

  if (!company) {
    return (
      <AppShell>
        <ScreenHeader title="Company" back />
        <main className="mx-auto w-full max-w-[1100px] px-4 py-8 md:px-8">
          <div className="rounded-lg border border-border bg-card px-6 py-10 text-center">
            <p className="text-sm font-medium text-foreground">This company page is not available.</p>
            <Link to="/companies" className="mt-3 inline-block text-sm font-medium text-primary hover:underline">
              Back to company directory
            </Link>
          </div>
        </main>
      </AppShell>
    );
  }

  const isOwner = user?.id === company.owner_id;

  return (
    <AppShell>
      <ScreenHeader title={company.name} back />
      <main className="mx-auto w-full max-w-[1100px] px-4 py-5 pb-10 md:px-8 md:py-8">
        {editing && user ? (
          <section className="rounded-lg border border-border bg-card p-4 md:p-6">
            <div className="mb-4 border-b border-border pb-4">
              <h2 className="text-sm font-semibold tracking-tight text-foreground">Edit company page</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Update the details shown on your public company profile.
              </p>
            </div>
            <CompanyForm
              userId={user.id}
              company={company}
              saving={save.isPending}
              onSubmit={(input) => save.mutate(input)}
              onCancel={() => setEditing(false)}
            />
          </section>
        ) : (
          <div className="space-y-6">
            <section className="overflow-hidden rounded-lg border border-border bg-card">
              {company.cover_url ? (
                <img src={company.cover_url} alt={`${company.name} cover`} className="h-40 w-full object-cover md:h-56" />
              ) : (
                <div className="h-40 w-full bg-muted/60 md:h-56" />
              )}
              <div className="p-4 md:p-6">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="flex min-w-0 items-start gap-3 md:gap-4">
                    {company.logo_url ? (
                      <img
                        src={company.logo_url}
                        alt={`${company.name} logo`}
                        className="-mt-12 size-16 shrink-0 rounded-lg border border-border bg-card object-cover md:-mt-14 md:size-20"
                      />
                    ) : (
                      <span className="-mt-12 flex size-16 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-base font-semibold text-foreground md:-mt-14 md:size-20 md:text-lg">
                        {initials(company.name)}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">Company</p>
                      <h1 className="mt-1 truncate text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
                        {company.name}
                      </h1>
                      {company.tagline ? (
                        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                          {company.tagline}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  {isOwner ? (
                    <Button size="sm" variant="outline" className="h-9 gap-2 rounded-md self-start" onClick={() => setEditing(true)}>
                      <PencilSimple size={14} /> Edit page
                    </Button>
                  ) : null}
                </div>

                <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-border pt-4 md:grid-cols-4">
                  <div className="min-w-0">
                    <p className="text-[11px] text-muted-foreground">Industry</p>
                    <p className="mt-1 truncate text-sm text-foreground">{company.industry ?? "-"}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-muted-foreground">Location</p>
                    <p className="mt-1 truncate text-sm text-foreground">{company.location ?? "Africa"}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-muted-foreground">Team size</p>
                    <p className="mt-1 font-mono text-sm tnum text-foreground">
                      {company.company_size ? `${company.company_size}` : "-"}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-muted-foreground">Open roles</p>
                    <p className="mt-1 font-mono text-sm tnum text-foreground">{jobs.length}</p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
                  {company.industry ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Buildings size={14} /> {company.industry}
                    </span>
                  ) : null}
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={14} /> {company.location ?? "Africa"}
                  </span>
                  {company.company_size ? (
                    <span className="inline-flex items-center gap-1.5">
                      <UsersThree size={14} /> <span className="font-mono tnum">{company.company_size}</span> people
                    </span>
                  ) : null}
                  {company.website ? (
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex min-w-0 items-center gap-1.5 text-primary hover:underline"
                    >
                      <Globe size={14} className="shrink-0" />
                      <span className="truncate">{company.website.replace(/^https?:\/\//, "")}</span>
                    </a>
                  ) : null}
                </div>
              </div>
            </section>

            <section className="rounded-lg border border-border bg-card p-5 md:p-6">
              <h2 className="text-base font-semibold tracking-tight text-foreground">About</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {company.about ?? "This company has not added an about section yet."}
              </p>
            </section>

            <section className="space-y-4">
              <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight text-foreground">
                    <Briefcase size={16} /> Open roles
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    <span className="font-mono tnum">{jobs.length}</span> active {jobs.length === 1 ? "role" : "roles"}
                  </p>
                </div>
                {isOwner ? (
                  <Link to="/gigs" className="text-xs font-medium text-primary hover:underline">
                    Post a role
                  </Link>
                ) : null}
              </div>
              {jobs.length ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {jobs.map((job) => <OpportunityCard key={job.id} opportunity={job} />)}
                </div>
              ) : (
                <div className="rounded-lg border border-border bg-card px-6 py-10 text-center">
                  <p className="text-sm font-medium text-foreground">No open roles right now</p>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {company.name} has no active listings at the moment.
                  </p>
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </AppShell>
  );
}
