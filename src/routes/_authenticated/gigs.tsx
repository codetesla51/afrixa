import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useState } from "react";
import { toast } from "sonner";
import { CurrencyDollar, Timer, Toolbox } from "@phosphor-icons/react";

import { createOpportunity, listGigs } from "@/lib/workspace.functions";
import { AppShell, ScreenHeader } from "@/components/afrixa/AppShell";
import { GigCard } from "@/components/afrixa/OpportunityCard";
import { useAuth } from "@/hooks/useAuth";
import { SKILLS, type Opportunity } from "@/lib/afrixa";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/gigs")({
  head: () => ({
    meta: [
      { title: "Post a gig - Afrixa" },
      {
        name: "description",
        content: "Create a paid gig on Afrixa with clear scope, delivery timing and escrow-ready pricing.",
      },
      { property: "og:title", content: "Post a gig - Afrixa" },
      {
        property: "og:description",
        content: "Publish a gig and connect with verified African talent through secure escrow.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GigsPage,
});

function GigsPage() {
  const { user, profile } = useAuth();
  const isClient = profile?.role === "client";

  return (
    <AppShell>
      {isClient ? (
        <PostGigForm user={user} profile={profile} />
      ) : (
        <TalentGigsFeed />
      )}
    </AppShell>
  );
}

function TalentGigsFeed() {
  const { data: gigs = [], isLoading } = useQuery({
    queryKey: ["opportunities", "gigs-feed"],
    queryFn: () => listGigs() as Promise<Opportunity[]>,
  });

  const escrowCount = gigs.filter((gig) => gig.escrow_funded).length;
  const skillCount = new Set(gigs.flatMap((gig) => gig.skills ?? [])).size;

  return (
    <>
      <ScreenHeader title="" />
      <main className="mx-auto w-full max-w-[1100px] px-4 py-5 pb-10 md:px-8 md:py-8">
        <div className="border-b border-border pb-5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
            Open gigs
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Fixed-scope work with clear pricing and delivery expectations.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-4 border-b border-border py-4 sm:grid-cols-3">
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">Available gigs</p>
            <p className="mt-1 font-mono text-lg font-medium tnum text-foreground">
              {isLoading ? "-" : gigs.length}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">Escrow funded</p>
            <p className="mt-1 font-mono text-lg font-medium tnum text-foreground">
              {isLoading ? "-" : escrowCount}
            </p>
          </div>
          <div className="min-w-0 col-span-2 sm:col-span-1">
            <p className="text-[11px] text-muted-foreground">Skills represented</p>
            <p className="mt-1 font-mono text-lg font-medium tnum text-foreground">
              {isLoading ? "-" : skillCount}
            </p>
          </div>
        </div>

        <div className="mt-6">
          {isLoading ? (
            <div className="rounded-lg border border-border bg-card px-4 py-8">
              <p className="text-sm text-muted-foreground">Loading gigs…</p>
            </div>
          ) : gigs.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {gigs.map((gig) => <GigCard key={gig.id} opportunity={gig} />)}
            </div>
          ) : (
            <section className="rounded-lg border border-border bg-card px-6 py-12 text-center">
              <div className="mx-auto flex size-11 items-center justify-center rounded-md border border-border bg-background text-muted-foreground">
                <Toolbox size={20} />
              </div>
              <h2 className="mt-4 text-base font-semibold tracking-tight text-foreground">No gigs yet</h2>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
                New client gigs will appear here when they are published.
              </p>
            </section>
          )}
        </div>
      </main>
    </>
  );
}

function PostGigForm({
  user,
  profile,
}: {
  user: ReturnType<typeof useAuth>["user"];
  profile: ReturnType<typeof useAuth>["profile"];
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [skill, setSkill] = useState("");
  const [customSkill, setCustomSkill] = useState("");
  const [price, setPrice] = useState("");
  const [deliveryDays, setDeliveryDays] = useState("7");

  const publish = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Sign in again to post a gig");
      const amount = Number(price);
      const days = Number(deliveryDays);
      const selectedSkill = skill === "other" ? customSkill.trim() : skill;
      if (!title.trim() || !description.trim() || !selectedSkill || !amount || !days) {
        throw new Error("Add a title, brief, skill, price and delivery time");
      }
      const opportunity = {
        title: title.trim(),
        description: description.trim(),
        category: "gig",
        company: profile?.business_name ?? profile?.full_name ?? "Afrixa client",
        client_id: user.id,
        country: profile?.country ?? null,
        currency: "USD",
        price_from: amount,
        delivery_days: days,
        escrow_funded: true,
        skills: [selectedSkill],
        work_mode: "Remote",
      };
      const created = await createOpportunity({ data: opportunity });
      return created.id;
    },
    onSuccess: (id) => {
      toast.success("Gig published");
      queryClient.invalidateQueries({ queryKey: ["opportunities"] });
      navigate({ to: "/jobs/$id", params: { id } });
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Could not publish gig"),
  });

  return (
    <>
      <ScreenHeader title="Post a gig" subtitle="Scope the work and protect payment" />
      <main className="mx-auto w-full max-w-3xl px-4 py-5 pb-10 md:px-8 md:py-8">
        <div className="border-b border-border pb-5">
          <p className="text-xs text-muted-foreground">New listing</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
            Create a paid gig
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Define the scope clearly so talent can price, plan, and deliver with confidence.
          </p>
        </div>

        <section className="grid grid-cols-1 gap-x-4 gap-y-4 border-b border-border py-4 sm:grid-cols-3">
          <Stat icon={<Toolbox size={18} />} label="Scope" value="Fixed" />
          <Stat icon={<CurrencyDollar size={18} />} label="Payment" value="Escrow ready" />
          <Stat icon={<Timer size={18} />} label="Delivery" value="Set by you" />
        </section>

        <section className="mt-6 rounded-lg border border-border bg-card p-4 md:p-6">
          <div className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="gig-title" className="text-xs text-muted-foreground">Gig title</Label>
              <Input
                id="gig-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Design a conversion-ready landing page"
                className="h-11 rounded-md bg-background"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="gig-brief" className="text-xs text-muted-foreground">Brief</Label>
              <Textarea
                id="gig-brief"
                rows={6}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe deliverables, review rounds and what the talent needs to start."
                className="rounded-md bg-background"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Primary skill</Label>
              <Select value={skill} onValueChange={setSkill}>
                <SelectTrigger className="h-11 rounded-md bg-background">
                  <SelectValue placeholder="Choose skill" />
                </SelectTrigger>
                <SelectContent>
                  {SKILLS.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                  <SelectItem value="other">Other - type your skill</SelectItem>
                </SelectContent>
              </Select>
              {skill === "other" ? (
                <Input
                  id="custom-skill"
                  value={customSkill}
                  onChange={(event) => setCustomSkill(event.target.value)}
                  placeholder="Type the skill you need"
                  aria-label="Custom primary skill"
                  autoFocus
                  className="h-11 rounded-md bg-background"
                />
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="gig-price" className="text-xs text-muted-foreground">Price from (USD)</Label>
                <Input
                  id="gig-price"
                  type="number"
                  min="1"
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  placeholder="500"
                  className="h-11 rounded-md bg-background font-mono tnum"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="gig-days" className="text-xs text-muted-foreground">Delivery (days)</Label>
                <Input
                  id="gig-days"
                  type="number"
                  min="1"
                  value={deliveryDays}
                  onChange={(event) => setDeliveryDays(event.target.value)}
                  className="h-11 rounded-md bg-background font-mono tnum"
                />
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-relaxed text-muted-foreground">
                The gig is published with USD pricing and remote delivery.
              </p>
              <Button className="h-11 rounded-md px-5" disabled={publish.isPending} onClick={() => publish.mutate()}>
                {publish.isPending ? "Publishing…" : "Publish gig"}
              </Button>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}

function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-2 text-muted-foreground">
        <span className="text-secondary">{icon}</span>
        <p className="text-[11px]">{label}</p>
      </div>
      <p className="mt-1 text-sm font-medium text-foreground">{value}</p>
    </div>
  );
}