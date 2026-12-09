import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { money } from "@/lib/afrixa";
import { advanceMilestone, type Milestone } from "@/lib/contracts.functions";
import { cn } from "@/lib/utils";

const STATUS_META: Record<string, { label: string; dot: string; text: string }> = {
  planned: { label: "Awaiting funding", dot: "bg-muted-foreground/40", text: "text-muted-foreground" },
  funded: { label: "Funded", dot: "bg-gold", text: "text-gold-foreground" },
  in_progress: { label: "In progress", dot: "bg-gold", text: "text-gold-foreground" },
  submitted: { label: "Submitted for review", dot: "bg-intl", text: "text-foreground" },
  paid: { label: "Approved and paid", dot: "bg-secondary", text: "text-secondary" },
  approved: { label: "Approved", dot: "bg-secondary", text: "text-secondary" },
  cancelled: { label: "Cancelled", dot: "bg-destructive", text: "text-destructive" },
};

export function MilestoneRow({
  milestone,
  role,
}: {
  milestone: Milestone;
  role: "client" | "talent";
}) {
  const queryClient = useQueryClient();
  const advance = useServerFn(advanceMilestone);
  const [submitting, setSubmitting] = useState(false);
  const [note, setNote] = useState("");
  const [url, setUrl] = useState("");

  const act = useMutation({
    mutationFn: (input: {
      action: "fund" | "start" | "submit" | "approve" | "cancel";
      note?: string;
      url?: string;
    }) =>
      advance({
        data: {
          milestoneId: milestone.id,
          action: input.action,
          ...(input.note ? { note: input.note } : {}),
          ...(input.url ? { url: input.url } : {}),
        },
      }),
    onSuccess: (_result, variables) => {
      setSubmitting(false);
      setNote("");
      setUrl("");
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      const messages: Record<string, string> = {
        fund: "Milestone funded from your wallet",
        start: "Work started",
        submit: "Work submitted for review",
        approve: "Approved - payment released",
        cancel: "Milestone cancelled and refunded",
      };
      toast.success(messages[variables.action] ?? "Updated");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const meta = STATUS_META[milestone.status] ?? STATUS_META["planned"]!;
  const isClient = role === "client";
  const settled = ["paid", "cancelled"].includes(milestone.status);

  return (
    <div className="group relative flex gap-3 py-3.5 pl-1 pr-0 transition-colors hover:bg-muted/40">
      <div
        className={cn(
          "tnum mt-0.5 grid size-7 shrink-0 place-items-center rounded-md border text-[11px] font-medium",
          settled
            ? "border-secondary/30 bg-secondary/10 text-secondary"
            : milestone.status === "planned"
              ? "border-border bg-muted text-muted-foreground"
              : "border-gold/40 bg-gold/15 text-gold-foreground",
        )}
      >
        {String(milestone.position).padStart(2, "0")}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <div className="min-w-0">
            <p className="text-sm font-medium leading-snug">{milestone.title}</p>
            {milestone.description ? (
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                {milestone.description}
              </p>
            ) : null}
          </div>
          <p className="tnum shrink-0 text-sm font-medium">
            {money(milestone.amount, milestone.currency)}
          </p>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
          <span className={cn("inline-flex items-center gap-1.5", meta.text)}>
            <span aria-hidden className={cn("size-1.5 rounded-full", meta.dot)} />
            {meta.label}
          </span>
          {milestone.due_date ? (
            <span className="tnum text-muted-foreground">
              Due {new Date(milestone.due_date).toLocaleDateString()}
            </span>
          ) : null}
        </div>

        {milestone.status === "submitted" &&
        (milestone.deliverable_note || milestone.deliverable_url) ? (
          <div className="mt-2.5 rounded-md border border-border bg-muted/60 px-3 py-2 text-xs">
            {milestone.deliverable_note ? (
              <p className="leading-relaxed">{milestone.deliverable_note}</p>
            ) : null}
            {milestone.deliverable_url ? (
              <a
                href={milestone.deliverable_url}
                target="_blank"
                rel="noreferrer noopener"
                className="mt-1 block truncate font-medium text-intl underline-offset-2 hover:underline"
              >
                {milestone.deliverable_url}
              </a>
            ) : null}
          </div>
        ) : null}

        {submitting ? (
          <div className="mt-2.5 space-y-2">
            <Textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="What did you deliver?"
              rows={2}
            />
            <Input
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="Link to the work (optional)"
              inputMode="url"
            />
            <div className="flex gap-2">
              <Button
                size="sm"
                className="flex-1"
                disabled={act.isPending}
                onClick={() => act.mutate({ action: "submit", note, url })}
              >
                {act.isPending ? "Submitting…" : "Send for review"}
              </Button>
              <Button size="sm" variant="outline" onClick={() => setSubmitting(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-2.5 flex flex-wrap gap-2">
            {isClient && milestone.status === "planned" ? (
              <Button size="sm" disabled={act.isPending} onClick={() => act.mutate({ action: "fund" })}>
                Fund from wallet
              </Button>
            ) : null}
            {!isClient && milestone.status === "funded" ? (
              <Button size="sm" disabled={act.isPending} onClick={() => act.mutate({ action: "start" })}>
                Start work
              </Button>
            ) : null}
            {!isClient && ["funded", "in_progress"].includes(milestone.status) ? (
              <Button size="sm" variant="outline" onClick={() => setSubmitting(true)}>
                Submit work
              </Button>
            ) : null}
            {isClient && milestone.status === "submitted" ? (
              <Button
                size="sm"
                disabled={act.isPending}
                onClick={() => act.mutate({ action: "approve" })}
              >
                Approve and release
              </Button>
            ) : null}
            {isClient && !settled ? (
              <Button
                size="sm"
                variant="ghost"
                className="text-muted-foreground"
                disabled={act.isPending}
                onClick={() => act.mutate({ action: "cancel" })}
              >
                Cancel
              </Button>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
