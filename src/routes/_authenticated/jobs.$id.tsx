import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Buildings, MapPin, ShieldCheck } from "@phosphor-icons/react";

import { openDirectConversation } from "@/lib/social.data";
import {
  countProposals,
  createProposal,
  getMyProposal,
  getOpportunity,
} from "@/lib/workspace.functions";
import { useAuth } from "@/hooks/useAuth";
import { AppShell, ScreenHeader } from "@/components/afrixa/AppShell";
import { EscrowBadge, SkillChip } from "@/components/afrixa/OpportunityCard";
import { budgetLabel, money, timeLeft, type Opportunity } from "@/lib/afrixa";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { uploadUserFile } from "@/lib/uploads";

export const Route = createFileRoute("/_authenticated/jobs/$id")({
  head: () => ({
    meta: [
      { title: "Opportunity details - Afrixa" },
      {
        name: "description",
        content:
          "Review the brief, budget and escrow status, then send a proposal directly to the client on Afrixa.",
      },
      { property: "og:title", content: "Opportunity details - Afrixa" },
      {
        property: "og:description",
        content: "Full brief, budget and escrow status with one-tap proposals.",
      },
    ],
  }),
  component: JobDetailPage,
});

function JobDetailPage() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [cover, setCover] = useState("");
  const [bid, setBid] = useState("");
  const [days, setDays] = useState("");
  const [years, setYears] = useState("");
  const [resume, setResume] = useState<{ url: string; name: string } | null>(null);
  const [samples, setSamples] = useState<{ url: string; name: string }[]>([]);
  const [uploading, setUploading] = useState<null | "resume" | "samples">(null);

  async function handleUpload(kind: "resume" | "samples", files: FileList | null) {
    if (!files?.length || !user) return;
    const tooBig = [...files].find((file) => file.size > 10 * 1024 * 1024);
    if (tooBig) {
      toast.error("Each file must be smaller than 10MB");
      return;
    }
    setUploading(kind);
    try {
      if (kind === "resume") {
        const file = files[0]!;
        const url = await uploadUserFile("portfolio", user.id, file);
        setResume({ url, name: file.name });
      } else {
        const uploaded = await Promise.all(
          [...files].slice(0, 5).map(async (file) => ({
            url: await uploadUserFile("portfolio", user.id, file),
            name: file.name,
          })),
        );
        setSamples((prev) => [...prev, ...uploaded].slice(0, 5));
      }
      toast.success("File attached");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(null);
    }
  }

  const { data: job, isLoading } = useQuery({
    queryKey: ["opportunity", id],
    queryFn: () => getOpportunity({ data: { id } }) as Promise<Opportunity | null>,
  });

  const { data: existing } = useQuery({
    queryKey: ["proposal", id, user?.id],
    enabled: Boolean(user?.id),
    queryFn: () => getMyProposal({ data: { opportunityId: id } }),
  });

  const isOwner = Boolean(user?.id && job?.client_id && job.client_id === user.id);

  const { data: proposalCount = 0 } = useQuery({
    queryKey: ["opportunity-proposal-count", id],
    enabled: isOwner,
    queryFn: () => countProposals({ data: { opportunityId: id } }),
  });

  const apply = useMutation({
    mutationFn: async () => {
      if (!user || !job) throw new Error("Not signed in");
      await createProposal({
        data: {
          opportunityId: job.id,
          coverLetter: cover,
          bidAmount: bid ? Number(bid) : null,
          currency: job.currency,
          deliveryDays: days ? Number(days) : null,
          resumeUrl: resume?.url ?? null,
          resumeName: resume?.name ?? null,
          portfolioUrls: samples.map((item) => item.url),
          yearsExperience: years.trim() || null,
        },
      });
    },
    onSuccess: () => {
      toast.success("Proposal sent. The client will be notified.");
      setOpen(false);
      queryClient.invalidateQueries({ queryKey: ["proposal", id] });
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Could not send proposal"),
  });

  const message = useMutation({
    mutationFn: async () => {
      if (!user || !job?.client_id) throw new Error("This poster is not reachable yet");
      return await openDirectConversation({ data: { otherId: job.client_id } });
    },
    onSuccess: (conversationId) =>
      navigate({ to: "/messages/$id", params: { id: conversationId } }),
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Could not open chat"),
  });

  if (isLoading) {
    return (
      <AppShell>
        <ScreenHeader title="Opportunity" back />
        <main className="mx-auto w-full max-w-[1100px] px-4 py-8 md:px-8">
          <p className="text-sm text-muted-foreground">Loading…</p>
        </main>
      </AppShell>
    );
  }

  if (!job) {
    return (
      <AppShell>
        <ScreenHeader title="Opportunity" back />
        <main className="mx-auto w-full max-w-[1100px] px-4 py-8 md:px-8">
          <div className="rounded-lg border border-border bg-card px-6 py-10 text-center">
            <p className="text-sm font-medium text-foreground">This opportunity is no longer available.</p>
          </div>
        </main>
      </AppShell>
    );
  }

  const left = timeLeft(job.deadline);

  return (
    <AppShell>
      <ScreenHeader title="" back />

      <main className="mx-auto w-full max-w-[1100px] px-4 py-5 pb-10 md:px-8 md:py-8">
        <div className="border-b border-border pb-5">
          <h1 className="max-w-3xl text-2xl font-semibold tracking-tight text-foreground md:text-4xl">
            {job.title}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
            {job.client_id ? (
              <Link
                to="/talent/$id"
                params={{ id: job.client_id }}
                className="inline-flex items-center gap-1.5 text-foreground hover:underline"
              >
                <Buildings size={15} className="text-muted-foreground" /> {job.company}
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <Buildings size={15} /> {job.company}
              </span>
            )}
            <span className="text-border">/</span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={15} /> {job.country ?? "Remote"}
            </span>
            {job.work_mode ? (
              <>
                <span className="text-border">/</span>
                <span>{job.work_mode}</span>
              </>
            ) : null}
            {job.job_type ? (
              <>
                <span className="text-border">/</span>
                <span>{job.job_type}</span>
              </>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-4 border-b border-border py-4 md:grid-cols-4">
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">Budget</p>
            <p className="mt-1 font-mono text-base font-medium tnum text-foreground">{budgetLabel(job)}</p>
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">Timeline</p>
            <p className="mt-1 font-mono text-base font-medium tnum text-foreground">
              {job.delivery_days ? `${job.delivery_days} days` : left ?? "Open"}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">Escrow</p>
            <p className="mt-1 text-sm font-medium text-foreground">{job.escrow_funded ? "Funded" : "Not funded"}</p>
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">Rating</p>
            <p className="mt-1 font-mono text-base font-medium tnum text-foreground">
              {job.rating ? `${job.rating}` : "-"}
              {job.reviews_count ? <span className="ml-1 text-xs font-normal text-muted-foreground">({job.reviews_count})</span> : null}
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
          <div className="min-w-0 space-y-6">
            <section className="rounded-lg border border-border bg-card p-5 md:p-6">
              <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
                <div>
                  <h2 className="text-base font-semibold tracking-tight text-foreground">About this role</h2>
                  <p className="mt-1 text-xs text-muted-foreground">Scope, context, and expectations from the client.</p>
                </div>
                {job.escrow_funded ? <EscrowBadge /> : null}
              </div>
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {job.description ?? "The client has not added a detailed brief yet."}
              </p>

              <div className="mt-5 grid gap-x-4 gap-y-4 border-t border-border pt-4 sm:grid-cols-2">
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground">Experience level</p>
                  <p className="mt-1 text-sm text-foreground">{job.experience_level ?? "Not specified"}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground">Category</p>
                  <p className="mt-1 text-sm text-foreground">{job.category ?? "General"}</p>
                </div>
              </div>
            </section>

            {job.skills.length ? (
              <section className="rounded-lg border border-border bg-card p-5 md:p-6">
                <h2 className="text-base font-semibold tracking-tight text-foreground">Skills required</h2>
                <div className="mt-4 flex flex-wrap gap-2">
                  {job.skills.map((skill) => (
                    <SkillChip key={skill}>{skill}</SkillChip>
                  ))}
                </div>
              </section>
            ) : null}

            {job.escrow_funded ? (
              <section className="rounded-lg border border-border bg-card p-5">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-background text-secondary">
                    <ShieldCheck size={18} weight="fill" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">Escrow protected</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      Funds are held in Afrixa escrow and released when the client approves delivery.
                    </p>
                  </div>
                </div>
              </section>
            ) : null}
          </div>

          <div className="lg:sticky lg:top-24">
            {isOwner ? (
              <div className="rounded-lg border border-border bg-card p-5">
                <p className="text-xs text-muted-foreground">Your posting</p>
                <p className="mt-2 font-mono text-2xl font-semibold tnum text-foreground">{proposalCount}</p>
                <p className="mt-1 text-sm text-foreground">
                  {proposalCount === 1 ? "proposal received" : "proposals received"}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {proposalCount
                    ? "Review applications, accept the right fit, and manage escrow from your workspace."
                    : "Applications will appear here and in your proposals inbox."}
                </p>
                <div className="mt-5 space-y-2">
                  <Link
                    to="/proposals"
                    search={{ job: id }}
                    className="flex h-11 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    Review proposals{proposalCount ? ` (${proposalCount})` : ""}
                  </Link>
                  <Link
                    to="/wallet"
                    className="flex h-11 items-center justify-center rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted/40"
                  >
                    Manage escrow
                  </Link>
                </div>
              </div>
            ) : open ? (
              <div className="rounded-lg border border-border bg-card p-5">
                <div className="border-b border-border pb-4">
                  <p className="text-base font-semibold tracking-tight text-foreground">Send a proposal</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Share your approach, timeline, and supporting materials.
                  </p>
                </div>

                <div className="mt-4 space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="cover" className="text-xs text-muted-foreground">Cover letter</Label>
                    <Textarea
                      id="cover"
                      rows={5}
                      value={cover}
                      onChange={(event) => setCover(event.target.value)}
                      placeholder="Explain why you're the right fit and how you'll deliver."
                      className="rounded-md bg-background"
                    />
                    <p className="text-[11px] text-muted-foreground">Minimum 20 characters.</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <Label htmlFor="bid" className="text-xs text-muted-foreground">Your bid ({job.currency})</Label>
                      <Input
                        id="bid"
                        type="number"
                        value={bid}
                        onChange={(event) => setBid(event.target.value)}
                        placeholder={String(job.budget_max ?? job.price_from ?? 500)}
                        className="h-10 rounded-md bg-background font-mono tnum"
                      />
                    </div>
                    <div className="space-y-1.5 min-w-0">
                      <Label htmlFor="days" className="text-xs text-muted-foreground">Delivery (days)</Label>
                      <Input
                        id="days"
                        type="number"
                        value={days}
                        onChange={(event) => setDays(event.target.value)}
                        placeholder={String(job.delivery_days ?? 7)}
                        className="h-10 rounded-md bg-background font-mono tnum"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="years" className="text-xs text-muted-foreground">Years of relevant experience</Label>
                    <Input
                      id="years"
                      value={years}
                      onChange={(event) => setYears(event.target.value)}
                      placeholder="e.g. 4 years"
                      maxLength={40}
                      className="h-10 rounded-md bg-background"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="resume" className="text-xs text-muted-foreground">Resume / CV</Label>
                    <Input
                      id="resume"
                      type="file"
                      accept=".pdf,.doc,.docx"
                      disabled={uploading !== null}
                      onChange={(event) => handleUpload("resume", event.target.files)}
                      className="rounded-md bg-background"
                    />
                    {resume ? (
                      <p className="truncate text-[11px] text-secondary">Attached: {resume.name}</p>
                    ) : (
                      <p className="text-[11px] text-muted-foreground">PDF or Word, up to 10MB.</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="samples" className="text-xs text-muted-foreground">Portfolio samples (up to 5)</Label>
                    <Input
                      id="samples"
                      type="file"
                      multiple
                      accept="image/*,.pdf"
                      disabled={uploading !== null}
                      onChange={(event) => handleUpload("samples", event.target.files)}
                      className="rounded-md bg-background"
                    />
                    {samples.length ? (
                      <ul className="space-y-1 border-t border-border pt-2">
                        {samples.map((item) => (
                          <li key={item.url} className="truncate text-[11px] text-secondary">
                            {item.name}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>

                  <div className="flex gap-2 border-t border-border pt-4">
                    <Button variant="outline" className="h-10 flex-1 rounded-md" onClick={() => setOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      className="h-10 flex-1 rounded-md"
                      disabled={apply.isPending || uploading !== null || cover.trim().length < 20}
                      onClick={() => apply.mutate()}
                    >
                      {uploading ? "Uploading…" : apply.isPending ? "Sending…" : "Submit proposal"}
                    </Button>
                  </div>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    Payment of <span className="font-mono tnum">{money(job.budget_max ?? job.price_from, job.currency)}</span>{" "}
                    is released only when work is approved.
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-border bg-card p-5">
                <p className="text-xs text-muted-foreground">Apply</p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Send a proposal with your price, delivery time, and relevant experience.
                </p>
                <div className="mt-4 border-t border-border pt-4">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <span className="text-xs text-muted-foreground">Budget</span>
                    <span className="font-mono text-sm tnum text-foreground">{budgetLabel(job)}</span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="h-11 flex-1 rounded-md"
                      disabled={message.isPending}
                      onClick={() => message.mutate()}
                    >
                      Message
                    </Button>
                    <Button
                      className="h-11 flex-1 rounded-md"
                      disabled={Boolean(existing)}
                      onClick={() => setOpen(true)}
                    >
                      {existing ? "Proposal sent" : "Apply now"}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </AppShell>
  );
}
