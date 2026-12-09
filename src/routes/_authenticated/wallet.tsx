import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDownLeft, ArrowUpRight, Bank, CreditCard, Plus, ShieldCheck } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { toast } from "sonner";

import { getEarningsSeries, listWalletEscrows, listWalletTransactions } from "@/lib/workspace.functions";
import { AppShell, ScreenHeader } from "@/components/afrixa/AppShell";
import { useAuth } from "@/hooks/useAuth";
import { advanceEscrow } from "@/lib/hiring.functions";
import { getWalletBalance, startWalletTopUp } from "@/lib/payments.functions";
import { money } from "@/lib/afrixa";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

type Escrow = {
  id: string;
  title: string;
  company: string | null;
  amount: number;
  currency: string;
  status: string;
  client_id: string | null;
  talent_id: string | null;
};


const EARNINGS_CONFIG = {
  credited: { label: "Received", color: "var(--color-secondary)" },
  debited: { label: "Withdrawn", color: "var(--color-gold)" },
} satisfies ChartConfig;

type Transaction = {
  id: string;
  amount: number;
  currency: string;
  type: string;
  description: string | null;
  created_at: string;
};

export const Route = createFileRoute("/_authenticated/wallet")({
  head: () => ({
    meta: [
      { title: "Wallet and escrow - Afrixa" },
      {
        name: "description",
        content: "Track Afrixa escrow balances, releases, payout methods and work-related transactions.",
      },
      { property: "og:title", content: "Wallet and escrow - Afrixa" },
      {
        property: "og:description",
        content: "Your protected Afrixa payments, escrow milestones and payout readiness.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WalletPage,
});

function WalletPage() {
  const { user } = useAuth();

  const { data: escrows = [], isLoading } = useQuery({
    queryKey: ["wallet-escrows", user?.id],
    enabled: Boolean(user?.id),
    queryFn: () => listWalletEscrows(),
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ["transactions", user?.id],
    enabled: Boolean(user?.id),
    queryFn: () => listWalletTransactions(),
  });

  const { data: earningsRows = [] } = useQuery({
    queryKey: ["wallet-earnings", user?.id],
    enabled: Boolean(user?.id),
    queryFn: () => getEarningsSeries(),
  });

  const earnings = useMemo(() => {
    const byMonth = new Map(earningsRows.map((row) => [row.month, row]));
    const now = new Date();
    let credited = 0;
    let debited = 0;
    const rows = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const row = byMonth.get(key);
      const inValue = Number(row?.credited ?? 0);
      const outValue = Number(row?.debited ?? 0);
      credited += inValue;
      debited += outValue;
      return {
        label: date.toLocaleDateString("en", { month: "short" }),
        full: date.toLocaleDateString("en", { month: "long", year: "numeric" }),
        credited: inValue,
        debited: outValue,
      };
    });
    return { rows, credited, debited };
  }, [earningsRows]);

  const queryClient = useQueryClient();
  const advance = useServerFn(advanceEscrow);
  const escrowMutation = useMutation({
    mutationFn: (input: { escrowId: string; action: "start" | "deliver" | "release" }) => advance({ data: input }),
    onSuccess: async () => {
      toast.success("Escrow updated");
      await queryClient.invalidateQueries({ queryKey: ["wallet-escrows", user?.id] });
      await queryClient.invalidateQueries({ queryKey: ["transactions", user?.id] });
      await queryClient.invalidateQueries({ queryKey: ["wallet-earnings", user?.id] });
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "Could not update this escrow"),
  });

  const fetchBalance = useServerFn(getWalletBalance);
  const topUp = useServerFn(startWalletTopUp);
  const { data: wallet } = useQuery({
    queryKey: ["wallet-balance"],
    enabled: Boolean(user?.id),
    queryFn: () => fetchBalance(),
  });

  const currency = wallet?.currency ?? "NGN";

  const [topUpOpen, setTopUpOpen] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState("10000");

  const topUpMutation = useMutation({
    mutationFn: (provider: "paystack" | "flutterwave") =>
      topUp({ data: { provider, amount: Number(topUpAmount), currency: wallet?.currency ?? "NGN" } }),
    onSuccess: (result) => {
      toast.info("Opening secure checkout…");
      window.location.href = result.authorizationUrl;
    },
    onError: (error: unknown) => toast.error(error instanceof Error ? error.message : "Could not start checkout"),
  });

  const heldInEscrow = escrows
    .filter((item: Escrow) => item.status !== "released")
    .reduce((total: number, item: Escrow) => total + Number(item.amount), 0);

  return (
    <AppShell>
      <ScreenHeader title="Wallet" subtitle="Balance, escrow and payouts" back />

      <main>
        <section aria-label="Balance" className="grid border-b border-border md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.8fr)]">
          <div className="border-b border-border px-4 py-5 md:border-b-0 md:border-r md:px-6">
            <p className="text-[11px] text-muted-foreground">Available balance</p>
            <p className="tnum mt-1 text-3xl font-medium md:text-4xl">
              {money(wallet?.balance ?? 0, currency)}
            </p>
            <Button
              className="mt-3 h-9 rounded-sm px-3 text-xs"
              onClick={() => setTopUpOpen(true)}
              disabled={topUpMutation.isPending}
            >
              <Plus size={15} /> Top up wallet
            </Button>
          </div>
          <div className="border-b border-border px-4 py-5 md:border-b-0 md:border-r md:px-6">
            <p className="text-[11px] text-muted-foreground">Held in escrow</p>
            <p className="tnum mt-1 text-2xl font-medium">
              {money(heldInEscrow, currency)}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">Released on client approval</p>
          </div>
          <div className="px-4 py-5 md:px-6">
            <p className="text-[11px] text-muted-foreground">Active escrows</p>
            <p className="tnum mt-1 text-2xl font-medium">{escrows.length}</p>
            <Link
              to="/contracts"
              className="mt-2 inline-block text-xs font-medium text-secondary hover:underline"
            >
              View contracts
            </Link>
          </div>
        </section>

        <section aria-label="Earnings chart" className="border-b border-border">
          <div className="flex flex-wrap items-end justify-between gap-4 px-4 pb-2 pt-4 md:px-6">
            <div>
              <h2 className="text-base font-semibold">Earnings</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Credits and withdrawals, last six months
              </p>
            </div>
            <div className="flex items-center gap-5">
              <span className="flex items-center gap-2 text-xs">
                <span aria-hidden className="size-2 rounded-sm bg-secondary" />
                <span className="text-muted-foreground">Received</span>
                <span className="tnum font-medium">{money(earnings.credited, currency)}</span>
              </span>
              <span className="flex items-center gap-2 text-xs">
                <span aria-hidden className="size-2 rounded-sm bg-gold" />
                <span className="text-muted-foreground">Out</span>
                <span className="tnum font-medium">{money(earnings.debited, currency)}</span>
              </span>
            </div>
          </div>

          <div className="px-2 pb-3 md:px-4">
            <ChartContainer config={EARNINGS_CONFIG} className="aspect-auto h-[200px] w-full">
              <BarChart data={earnings.rows} margin={{ top: 12, right: 8, left: 8, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="2 5" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={{ stroke: "var(--color-border)" }}
                  tickMargin={8}
                  tick={{ fontSize: 11 }}
                />
                <YAxis hide domain={[0, "dataMax"]} />
                <ChartTooltip
                  cursor={{ fill: "var(--color-muted)" }}
                  content={
                    <ChartTooltipContent
                      labelKey="full"
                      formatter={(value) => money(Number(value), currency)}
                    />
                  }
                />
                <Bar dataKey="credited" fill="var(--color-secondary)" radius={[4, 4, 0, 0]} maxBarSize={30} />
                <Bar dataKey="debited" fill="var(--color-gold)" radius={[4, 4, 0, 0]} maxBarSize={30} />
              </BarChart>
            </ChartContainer>
          </div>
        </section>

        <div className="grid md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] md:divide-x md:divide-border">
          <section className="border-b border-border md:border-b-0">
            <div className="flex items-baseline justify-between px-4 py-4 md:px-6">
              <h2 className="text-base font-semibold">Escrow ledger</h2>
              <span className="tnum text-[11px] text-muted-foreground">
                {escrows.length} open
              </span>
            </div>

            {isLoading ? (
              <p className="border-t border-border px-4 py-6 text-sm text-muted-foreground md:px-6">
                Loading escrow activity…
              </p>
            ) : escrows.length ? (
              <ul className="divide-y divide-border border-t border-border">
                {escrows.map((escrow: Escrow) => (
                  <li key={escrow.id} className="px-4 py-4 md:px-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold">{escrow.title}</h3>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {escrow.company ?? "Afrixa escrow"}
                        </p>
                        <p className="mt-2 inline-flex items-center gap-1 border border-secondary/30 px-1.5 py-0.5 text-[11px] font-medium capitalize text-secondary">
                          <ShieldCheck size={12} weight="fill" />
                          {escrow.status.replaceAll("_", " ")}
                        </p>
                      </div>
                      <p className="tnum shrink-0 text-sm font-medium">
                        {money(escrow.amount, escrow.currency)}
                      </p>
                    </div>
                    <EscrowActions
                      escrow={escrow}
                      userId={user?.id}
                      busy={escrowMutation.isPending}
                      onAction={(action) => escrowMutation.mutate({ escrowId: escrow.id, action })}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="border-t border-border px-4 py-6 text-sm text-muted-foreground md:px-6">
                Escrow activity appears here when funded work starts.
              </p>
            )}
          </section>

          <aside>
            <Link
              to="/payment-setup"
              className="flex items-center justify-between gap-3 border-b border-border px-4 py-4 transition-colors hover:bg-muted md:px-6"
            >
              <span>
                <span className="block text-sm font-semibold">Payment setup</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Bank, mobile money and checkout method
                </span>
              </span>
              <Bank size={18} className="shrink-0 text-secondary" />
            </Link>

            <div className="flex items-baseline justify-between px-4 pb-2 pt-4 md:px-6">
              <h2 className="text-base font-semibold">Transactions</h2>
              <span className="tnum text-[11px] text-muted-foreground">
                {transactions.length} records
              </span>
            </div>
            {transactions.length ? (
              <ul className="divide-y divide-border border-t border-border">
                {transactions.map((transaction: Transaction) => (
                  <li
                    key={transaction.id}
                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50 md:px-6"
                  >
                    <span
                      className={`grid size-7 shrink-0 place-items-center rounded-md border ${
                        transaction.type === "credit"
                          ? "border-secondary/30 bg-secondary/10 text-secondary"
                          : "border-border bg-muted text-muted-foreground"
                      }`}
                    >
                      {transaction.type === "credit" ? (
                        <ArrowDownLeft size={13} weight="bold" />
                      ) : (
                        <ArrowUpRight size={13} weight="bold" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm">{transaction.description ?? transaction.type}</p>
                      <p className="tnum text-[11px] text-muted-foreground">
                        {new Date(transaction.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <p
                      className={`tnum shrink-0 text-sm ${
                        transaction.type === "credit" ? "text-foreground" : "text-muted-foreground"
                      }`}
                    >
                      {transaction.type === "credit" ? "+" : "−"}
                      {money(transaction.amount, transaction.currency)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="border-t border-border px-4 py-6 text-sm text-muted-foreground md:px-6">
                No transactions yet.
              </p>
            )}
          </aside>
        </div>
      </main>

      <Dialog open={topUpOpen} onOpenChange={setTopUpOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Top up wallet</DialogTitle>
            <DialogDescription>
              Pay securely with your preferred gateway. Your balance can then fund escrows instantly.
            </DialogDescription>
          </DialogHeader>

          <Input
            type="number"
            min="100"
            inputMode="decimal"
            value={topUpAmount}
            onChange={(event) => setTopUpAmount(event.target.value)}
            placeholder="Amount"
            className="h-12"
          />

          <div className="space-y-2">
            <Button
              className="h-12 w-full justify-start"
              disabled={topUpMutation.isPending || Number(topUpAmount) <= 0}
              onClick={() => topUpMutation.mutate("paystack")}
            >
              <CreditCard size={18} /> Pay with Paystack
            </Button>
            <Button
              variant="outline"
              className="h-12 w-full justify-start bg-card"
              disabled={topUpMutation.isPending || Number(topUpAmount) <= 0}
              onClick={() => topUpMutation.mutate("flutterwave")}
            >
              <CreditCard size={18} /> Pay with Flutterwave
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

function EscrowActions({
  escrow,
  userId,
  busy,
  onAction,
}: {
  escrow: Escrow;
  userId: string | undefined;
  busy: boolean;
  onAction: (action: "start" | "deliver" | "release") => void;
}) {
  if (!userId) return null;
  const isTalent = escrow.talent_id === userId;
  const isClient = escrow.client_id === userId;

  const actions: { label: string; action: "start" | "deliver" | "release" }[] = [];
  if (isTalent && escrow.status === "funded") actions.push({ label: "Start work", action: "start" });
  if (isTalent && (escrow.status === "funded" || escrow.status === "in_progress")) {
    actions.push({ label: "Mark delivered", action: "deliver" });
  }
  if (isClient && escrow.status === "delivered") actions.push({ label: "Release payment", action: "release" });

  if (!actions.length) return null;

  return (
    <div className="mt-3 flex gap-2">
      {actions.map((item) => (
        <Button
          key={item.action}
          className="h-9 flex-1 rounded-sm text-xs"
          variant={item.action === "release" ? "default" : "outline"}
          disabled={busy}
          onClick={() => onAction(item.action)}
        >
          {item.label}
        </Button>
      ))}
    </div>
  );
}
