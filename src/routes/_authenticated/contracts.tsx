import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle, Plus, Wallet } from "@phosphor-icons/react";
import { toast } from "sonner";

import { AppShell, ScreenHeader } from "@/components/afrixa/AppShell";
import { MilestoneRow } from "@/components/afrixa/MilestoneRow";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { money } from "@/lib/afrixa";
import { addMilestone, createContract, listMyContracts } from "@/lib/contracts.functions";
import { listClientProposals } from "@/lib/hiring.functions";

export const Route = createFileRoute("/_authenticated/contracts")({
  head: () => ({
    meta: [
      { title: "Contracts & milestones - Afrixa" },
      {
        name: "description",
        content:
          "Track funded milestones on every Afrixa contract: fund a step, start work, submit deliverables and approve to release payment.",
      },
      { property: "og:title", content: "Contracts & milestones - Afrixa" },
      {
        property: "og:description",
        content: "Fund milestones, submit work and approve payments on your Afrixa contracts.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ContractsPage,
});

function ContractsPage() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const isClient = profile?.role === "client";

  const fetchContracts = useServerFn(listMyContracts);
  const fetchProposals = useServerFn(listClientProposals);
  const create = useServerFn(createContract);
  const addStep = useServerFn(addMilestone);

  const { data: contracts = [], isLoading } = useQuery({
    queryKey: ["contracts"],
    queryFn: () => fetchContracts(),
  });

  const { data: proposals = [] } = useQuery({
    queryKey: ["client-proposals", "for-contracts"],
    enabled: isClient,
    queryFn: () => fetchProposals(),
  });

  const [milestoneFor, setMilestoneFor] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");

  const startContract = useMutation({
    mutationFn: (input: { proposalId: string; title: string }) => create({ data: input }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
      toast.success("Contract created - add your milestones");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const saveMilestone = useMutation({
    mutationFn: async (contractId: string) =>
      addStep({
        data: {
          contractId,
          title: title.trim(),
          amount: Number(amount),
          ...(description.trim() ? { description: description.trim() } : {}),
          ...(dueDate ? { dueDate } : {}),
        },
      }),
    onSuccess: () => {
      setMilestoneFor(null);
      setTitle("");
      setDescription("");
      setAmount("");
      setDueDate("");
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
      toast.success("Milestone added");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const contractedProposals = new Set(
    contracts.map((contract) => contract.proposal_id).filter(Boolean) as string[],
  );
  const hireable = proposals.filter(
    (proposal) => proposal.status === "accepted" && !contractedProposals.has(proposal.id),
  );

  const totals = contracts.reduce(
    (acc, contract) => {
      const planned = contract.milestones
        .filter((m) => m.status !== "cancelled")
        .reduce((sum, m) => sum + m.amount, 0);
      acc.planned += planned;
      acc.funded += contract.funded_total;
      acc.paid += contract.paid_total;
      return acc;
    },
    { planned: 0, funded: 0, paid: 0 },
  );
  const currency = contracts[0]?.currency ?? "USD";

  return (
    <AppShell>
      <ScreenHeader
        title="Contracts"
        subtitle="Milestones, funding and approvals"
        back
        action={
          <Link
            to="/wallet"
            aria-label="Wallet"
            className="grid size-9 place-items-center rounded-md border border-border bg-card"
          >
            <Wallet size={18} />
          </Link>
        }
      />

      <main className="mx-auto w-full max-w-[900px] px-4 pb-10 md:px-8">
        {contracts.length > 0 ? (
          <section
            aria-label="Contract totals"
            className="grid grid-cols-3 divide-x divide-border border-b border-border pb-4"
          >
            {[
              { label: "Planned", value: totals.planned },
              { label: "In escrow", value: totals.funded },
              { label: "Paid out", value: totals.paid },
            ].map((item) => (
              <div key={item.label} className="px-3 py-3 first:pl-0 last:pr-0">
                <p className="text-[11px] text-muted-foreground">{item.label}</p>
                <p className="tnum mt-1 truncate text-base font-medium md:text-xl">
                  {money(item.value, currency)}
                </p>
              </div>
            ))}
          </section>
        ) : null}

        <div className="space-y-4 pt-4">
        {hireable.length > 0 ? (
          <section className="overflow-hidden rounded-lg border border-secondary/30 bg-secondary/5">
            <div className="border-b border-secondary/20 px-4 py-3">
              <h2 className="text-sm font-semibold">Ready for a contract</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                You accepted these freelancers. Set up a contract to plan milestones.
              </p>
            </div>
            <ul className="divide-y divide-border">
              {hireable.map((proposal) => (
                <li
                  key={proposal.id}
                  className="flex items-center justify-between gap-3 bg-card px-4 py-3"
                >
                  <div className="min-w-0">
                    <Link
                      to="/talent/$id"
                      params={{ id: proposal.talent_id }}
                      className="block truncate text-sm font-semibold hover:underline"
                    >
                      {proposal.talent_name}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">
                      {proposal.opportunity_title}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    disabled={startContract.isPending}
                    onClick={() =>
                      startContract.mutate({
                        proposalId: proposal.id,
                        title: proposal.opportunity_title,
                      })
                    }
                  >
                    Create
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {isLoading ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading contracts…</p>
        ) : contracts.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border px-6 py-12 text-center">
            <p className="text-sm font-semibold">No contracts yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {isClient
                ? "Accept a proposal, then create a contract to break the work into funded milestones."
                : "Once a client hires you, your contract and its milestones appear here."}
            </p>
          </div>
        ) : (
          contracts.map((contract) => {
            const total = contract.milestones
              .filter((m) => m.status !== "cancelled")
              .reduce((sum, m) => sum + m.amount, 0);
            const progress = total > 0 ? Math.round((contract.paid_total / total) * 100) : 0;
            return (
              <article
                key={contract.id}
                className="overflow-hidden rounded-lg border border-border bg-card"
              >
                <header className="border-b border-border px-4 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-semibold">{contract.title}</h2>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {contract.role === "client" ? "Freelancer" : "Client"} /{" "}
                        <Link
                          to="/talent/$id"
                          params={{ id: contract.role === "client" ? contract.talent_id : contract.client_id }}
                          className="font-medium text-foreground underline-offset-2 hover:underline"
                        >
                          {contract.counterparty_name}
                        </Link>
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md border border-border px-2 py-0.5 text-[11px] font-medium capitalize text-muted-foreground">
                      {contract.status}
                    </span>
                  </div>

                  <div className="mt-3">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="tnum text-xs text-muted-foreground">
                        {money(contract.paid_total, contract.currency)} paid of{" "}
                        {money(total, contract.currency)}
                      </p>
                      <span className="tnum text-[11px] font-medium">{progress}%</span>
                    </div>
                    <Progress value={progress} className="mt-1.5 h-1.5 rounded-full bg-muted" />
                    <p className="mt-1.5 text-[11px] text-muted-foreground">
                      {money(contract.funded_total, contract.currency)} held in escrow
                    </p>
                  </div>
                </header>

                <div className="px-4">
                  {contract.milestones.length === 0 ? (
                    <p className="py-6 text-center text-xs text-muted-foreground">
                      No milestones yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-border">
                      {contract.milestones.map((milestone) => (
                        <MilestoneRow
                          key={milestone.id}
                          milestone={milestone}
                          role={contract.role}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {contract.role === "client" && contract.status === "active" ? (
                  <div className="border-t border-border px-4 py-3">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => setMilestoneFor(contract.id)}
                    >
                      <Plus size={16} /> Add milestone
                    </Button>
                  </div>
                ) : null}

                {contract.status === "completed" ? (
                  <p className="flex items-center gap-1.5 border-t border-border px-4 py-3 text-xs font-medium text-secondary">
                    <CheckCircle size={14} weight="fill" /> All milestones approved and paid
                  </p>
                ) : null}
              </article>
            );
          })
        )}
        </div>
      </main>

      <Dialog
        open={Boolean(milestoneFor)}
        onOpenChange={(open) => {
          if (!open) setMilestoneFor(null);
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Add a milestone</DialogTitle>
            <DialogDescription>
              Fund each milestone separately. The freelancer is paid when you approve the work.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Milestone title"
            />
            <Textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What should be delivered? (optional)"
              rows={3}
            />
            <Input
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="Amount"
              inputMode="decimal"
            />
            <Input
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
              type="date"
              aria-label="Due date"
            />
            <Button
              className="w-full"
              disabled={!title.trim() || !Number(amount) || saveMilestone.isPending}
              onClick={() => milestoneFor && saveMilestone.mutate(milestoneFor)}
            >
              {saveMilestone.isPending ? "Saving…" : "Add milestone"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
