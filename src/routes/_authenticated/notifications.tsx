import { createFileRoute, Link } from "@tanstack/react-router";
import {
  BellRinging,
  ChatCircleDots,
  CurrencyCircleDollar,
  FileText,
  ShieldCheck,
} from "@phosphor-icons/react";
import { useState } from "react";

import { AppShell, ScreenHeader } from "@/components/afrixa/AppShell";
import { useNotifications, type Notification } from "@/hooks/useNotifications";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/notifications")({
  head: () => ({
    meta: [
      { title: "Notifications - Afrixa" },
      {
        name: "description",
        content: "Proposal, message and escrow updates across your Afrixa work in one activity feed.",
      },
      { property: "og:title", content: "Notifications - Afrixa" },
      { property: "og:description", content: "Stay on top of Afrixa hiring, messages and escrow events." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NotificationsPage,
});

const FILTERS = [
  { id: "all", label: "All" },
  { id: "proposal", label: "Proposals" },
  { id: "escrow", label: "Escrow" },
  { id: "message", label: "Messages" },
] as const;

type FilterId = (typeof FILTERS)[number]["id"];

function matches(item: Notification, filter: FilterId) {
  if (filter === "all") return true;
  if (filter === "proposal") return item.type === "proposal" || item.type === "hired";
  if (filter === "escrow") return item.type === "escrow" || item.type === "payment";
  return item.type === "message";
}

function visuals(type: string) {
  if (type === "message") return { Icon: ChatCircleDots, tone: "bg-primary/10 text-primary" };
  if (type === "proposal" || type === "hired") return { Icon: FileText, tone: "bg-secondary/15 text-secondary" };
  if (type === "payment") return { Icon: CurrencyCircleDollar, tone: "bg-secondary/15 text-secondary" };
  if (type === "escrow") return { Icon: ShieldCheck, tone: "bg-primary/10 text-primary" };
  return { Icon: BellRinging, tone: "bg-muted text-muted-foreground" };
}

function NotificationsPage() {
  const { items, unread, isLoading, markAllRead, markRead } = useNotifications();
  const [filter, setFilter] = useState<FilterId>("all");

  const visible = items.filter((item) => matches(item, filter));

  return (
    <AppShell>
      <ScreenHeader
        title="Notifications"
        subtitle={unread ? `${unread} unread` : "All caught up"}
        back
        action={
          unread ? (
            <Button variant="ghost" size="sm" onClick={() => void markAllRead()}>
              Mark read
            </Button>
          ) : null
        }
      />

      <div className="mx-auto w-full max-w-[840px] px-4 md:px-8">
        <div className="flex gap-5 overflow-x-auto border-b border-border">
          {FILTERS.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setFilter(option.id)}
              className={`relative shrink-0 whitespace-nowrap pb-2.5 pt-1 text-xs font-medium transition-colors ${
                filter === option.id ? "text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {option.label}
              {filter === option.id ? (
                <span aria-hidden className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-gold" />
              ) : null}
            </button>
          ))}
        </div>
      </div>

      <main className="mx-auto w-full max-w-[840px] px-4 pb-10 md:px-8">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading activity…</p>
        ) : visible.length ? (
          <ul className="divide-y divide-border border-b border-border">
            {visible.map((item) => {
              const { Icon, tone } = visuals(item.type);
              const card = (
                <article
                  className={`relative flex items-start gap-3 py-4 transition-colors ${
                    item.read_at ? "" : "bg-gold/[0.04]"
                  }`}
                >
                  {item.read_at ? null : (
                    <span aria-hidden className="absolute inset-y-3 left-0 w-0.5 rounded-r bg-gold" />
                  )}
                  <span className={`grid size-9 shrink-0 place-items-center rounded-md border border-transparent ${tone}`}>
                    <Icon size={17} weight="bold" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className={`text-sm ${item.read_at ? "font-medium" : "font-semibold"}`}>
                        {item.title}
                      </h2>
                      <span className="tnum shrink-0 text-[10px] text-muted-foreground">
                        {new Date(item.created_at).toLocaleDateString([], {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </div>
                    {item.body ? (
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.body}</p>
                    ) : null}
                  </div>
                </article>
              );

              return item.link ? (
                <li key={item.id}>
                  <Link
                    to={item.link as never}
                    className="block pl-2"
                    onClick={() => {
                      if (!item.read_at) void markRead(item.id);
                    }}
                  >
                    {card}
                  </Link>
                </li>
              ) : (
                <li key={item.id}>
                  <button
                    type="button"
                    className="block w-full pl-2 text-left"
                    onClick={() => {
                      if (!item.read_at) void markRead(item.id);
                    }}
                  >
                    {card}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-6 rounded-lg border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
            {filter === "all"
              ? "No activity yet. Proposals, messages and escrow updates will show up here."
              : "Nothing in this category yet."}
          </p>
        )}
      </main>
    </AppShell>
  );
}
