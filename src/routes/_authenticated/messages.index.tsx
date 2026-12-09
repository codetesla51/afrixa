import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ChatCircleText, MagnifyingGlass, PaperPlaneTilt } from "@phosphor-icons/react";

import { listConversations } from "@/lib/workspace.functions";
import { AppShell, ScreenHeader } from "@/components/afrixa/AppShell";
import { useAuth } from "@/hooks/useAuth";
import { initials } from "@/lib/afrixa";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/messages/")({
  head: () => ({
    meta: [
      { title: "Messages - Afrixa" },
      { name: "description", content: "Chat in real time with your Afrixa connections, clients and talent." },
      { property: "og:title", content: "Messages - Afrixa" },
      { property: "og:description", content: "Real-time chats with messages, photos and files on Afrixa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MessagesPage,
});

type Row = {
  id: string;
  subject: string | null;
  otherId: string;
  otherName: string;
  otherAvatar: string | null;
  otherHeadline: string | null;
  last_message_at: string;
  preview: string;
  unread: number;
};

function timeLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  return d.toDateString() === today.toDateString()
    ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString([], { month: "short", day: "numeric" });
}

function MessagesPage() {
  const { user } = useAuth();
  const [q, setQ] = useState("");

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["conversations", user?.id],
    enabled: Boolean(user?.id),
    queryFn: () => listConversations() as Promise<Row[]>,
    refetchInterval: 5000,
  });

  const filtered = rows.filter((r) => r.otherName.toLowerCase().includes(q.toLowerCase()));
  const unreadTotal = rows.reduce((sum, row) => sum + row.unread, 0);

  return (
    <AppShell>
      <ScreenHeader
        title="Messages"
        subtitle={unreadTotal > 0 ? `${unreadTotal} unread` : "Your conversations"}
      />

      <main className="mx-auto w-full max-w-2xl pb-10">
        <div className="sticky top-0 z-10 border-b border-border bg-card px-4 py-3 md:px-6">
          <div className="relative">
            <MagnifyingGlass
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by name"
              className="bg-background pl-9"
              aria-label="Search conversations"
            />
          </div>
        </div>

        {isLoading ? (
          <p className="px-4 py-6 text-sm text-muted-foreground md:px-6">Loading conversations…</p>
        ) : filtered.length ? (
          <ul className="divide-y divide-border">
            {filtered.map((r) => (
              <li key={r.id}>
                <Link
                  to="/messages/$id"
                  params={{ id: r.id }}
                  className={cn(
                    "group relative flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-muted/50 md:px-6",
                    r.unread > 0 && "bg-gold/[0.04]",
                  )}
                >
                  {r.unread > 0 ? (
                    <span aria-hidden className="absolute inset-y-3 left-0 w-0.5 rounded-r bg-gold" />
                  ) : null}

                  <span className="relative shrink-0">
                    {r.otherAvatar ? (
                      <img
                        src={r.otherAvatar}
                        alt=""
                        className="size-11 rounded-full object-cover ring-1 ring-border"
                      />
                    ) : (
                      <span className="surface-hero grid size-11 place-items-center rounded-full text-sm font-bold text-primary-foreground">
                        {initials(r.otherName)}
                      </span>
                    )}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span
                        className={cn(
                          "truncate text-sm",
                          r.unread > 0 ? "font-bold" : "font-semibold",
                        )}
                      >
                        {r.otherName}
                      </span>
                      <span className="tnum shrink-0 text-[11px] text-muted-foreground">
                        {timeLabel(r.last_message_at)}
                      </span>
                    </span>
                    <span className="mt-0.5 flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "truncate text-xs",
                          r.unread > 0 ? "font-medium text-foreground" : "text-muted-foreground",
                        )}
                      >
                        {r.preview}
                      </span>
                      {r.unread > 0 ? (
                        <span className="tnum grid h-5 min-w-5 shrink-0 place-items-center rounded-md bg-secondary px-1.5 text-[10px] font-bold text-secondary-foreground">
                          {r.unread}
                        </span>
                      ) : null}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <section className="mx-4 mt-6 rounded-lg border border-dashed border-border px-6 py-12 text-center md:mx-6">
            <ChatCircleText size={28} className="mx-auto text-secondary" />
            <h2 className="mt-3 text-base font-semibold">No conversations yet</h2>
            <p className="mx-auto mt-1 max-w-xs text-sm text-muted-foreground">
              Find people on the Network page and send a message to start.
            </p>
            <Link
              to="/network"
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-md border border-input px-3 text-sm font-semibold transition-colors hover:bg-muted"
            >
              <PaperPlaneTilt size={14} weight="bold" /> Go to Network
            </Link>
          </section>
        )}
      </main>
    </AppShell>
  );
}
