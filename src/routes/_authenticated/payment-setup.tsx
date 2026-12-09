import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bank, CheckCircle, DeviceMobile, Trash, ShieldCheck } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import {
  addPayoutMethod,
  deletePayoutMethod,
  getPaymentProfile,
  listPayoutMethods,
  savePreferredGateway,
  setDefaultPayoutMethod,
} from "@/lib/workspace.functions";
import { AppShell, ScreenHeader } from "@/components/afrixa/AppShell";
import { useAuth } from "@/hooks/useAuth";
import { COUNTRIES } from "@/lib/afrixa";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type PayoutMethod = {
  id: string;
  method: string;
  country: string | null;
  bank_name: string | null;
  bank_code: string | null;
  account_name: string | null;
  account_number: string | null;
  phone_number: string | null;
  is_default: boolean;
};

const GATEWAYS = [
  { id: "paystack", label: "Paystack", hint: "Cards, bank transfer, USSD" },
  { id: "flutterwave", label: "Flutterwave", hint: "Cards, mobile money, transfer" },
] as const;

const bankSchema = z.object({
  country: z.string().trim().min(1, "Choose a country").max(60),
  bank_name: z.string().trim().min(2, "Enter the bank name").max(80),
  bank_code: z.string().trim().max(12).optional(),
  account_name: z.string().trim().min(2, "Enter the account name").max(120),
  account_number: z
    .string()
    .trim()
    .regex(/^[0-9]{6,20}$/, "Account number must be 6-20 digits"),
});

const momoSchema = z.object({
  country: z.string().trim().min(1, "Choose a country").max(60),
  account_name: z.string().trim().min(2, "Enter the account name").max(120),
  phone_number: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{7,15}$/, "Enter a valid phone number"),
});

export const Route = createFileRoute("/_authenticated/payment-setup")({
  head: () => ({
    meta: [
      { title: "Payment setup - Afrixa" },
      {
        name: "description",
        content:
          "Add your bank or mobile money details and choose a payment method before funding a gig's escrow on Afrixa.",
      },
      { property: "og:title", content: "Payment setup - Afrixa" },
      {
        property: "og:description",
        content: "Set up bank details and a checkout method so escrow funding is one tap on Afrixa.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PaymentSetupPage,
});

function PaymentSetupPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const userId = user?.id;

  const [kind, setKind] = useState<"bank_transfer" | "mobile_money">("bank_transfer");
  const [gateway, setGateway] = useState<string>("paystack");
  const [form, setForm] = useState({
    country: "Nigeria",
    bank_name: "",
    bank_code: "",
    account_name: "",
    account_number: "",
    phone_number: "",
  });

  const { data: profile } = useQuery({
    queryKey: ["payment-profile", userId],
    enabled: Boolean(userId),
    queryFn: () => getPaymentProfile(),
  });

  const { data: methods = [], isLoading } = useQuery({
    queryKey: ["payout-methods", userId],
    enabled: Boolean(userId),
    queryFn: () => listPayoutMethods() as Promise<PayoutMethod[]>,
  });

  useEffect(() => {
    if (profile?.preferred_gateway) setGateway(profile.preferred_gateway);
    if (profile?.country) setForm((prev) => ({ ...prev, country: profile.country as string }));
  }, [profile?.preferred_gateway, profile?.country]);

  const saveGateway = useMutation({
    mutationFn: async (value: string) => {
      await savePreferredGateway({ data: { gateway: value } });
    },
    onSuccess: async () => {
      toast.success("Checkout method saved");
      await queryClient.invalidateQueries({ queryKey: ["payment-profile", userId] });
    },
    onError: (error: unknown) => toast.error(error instanceof Error ? error.message : "Could not save"),
  });

  const addMethod = useMutation({
    mutationFn: async () => {
      const makeDefault = methods.length === 0;
      if (kind === "bank_transfer") {
        const parsed = bankSchema.parse(form);
        await addPayoutMethod({
          data: {
            method: "bank_transfer",
            country: parsed.country,
            bank_name: parsed.bank_name,
            bank_code: parsed.bank_code || null,
            account_name: parsed.account_name,
            account_number: parsed.account_number,
            is_default: makeDefault,
          },
        });
        return;
      }
      const parsed = momoSchema.parse(form);
      await addPayoutMethod({
        data: {
          method: "mobile_money",
          country: parsed.country,
          account_name: parsed.account_name,
          phone_number: parsed.phone_number,
          is_default: makeDefault,
        },
      });
    },
    onSuccess: async () => {
      toast.success("Payment details added");
      setForm((prev) => ({
        ...prev,
        bank_name: "",
        bank_code: "",
        account_name: "",
        account_number: "",
        phone_number: "",
      }));
      await queryClient.invalidateQueries({ queryKey: ["payout-methods", userId] });
    },
    onError: (error: unknown) => {
      if (error instanceof z.ZodError) {
        toast.error(error.issues[0]?.message ?? "Check the details you entered");
        return;
      }
      toast.error(error instanceof Error ? error.message : "Could not save these details");
    },
  });

  const setDefault = useMutation({
    mutationFn: async (id: string) => {
      await setDefaultPayoutMethod({ data: { id } });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["payout-methods", userId] });
    },
    onError: (error: unknown) => toast.error(error instanceof Error ? error.message : "Could not update"),
  });

  const removeMethod = useMutation({
    mutationFn: async (id: string) => {
      await deletePayoutMethod({ data: { id } });
    },
    onSuccess: async () => {
      toast.success("Removed");
      await queryClient.invalidateQueries({ queryKey: ["payout-methods", userId] });
    },
    onError: (error: unknown) => toast.error(error instanceof Error ? error.message : "Could not remove"),
  });

  const busy = addMethod.isPending || setDefault.isPending || removeMethod.isPending || saveGateway.isPending;
  const ready = methods.length > 0 && Boolean(profile?.preferred_gateway);

  return (
    <AppShell>
      <ScreenHeader title="Payment setup" subtitle="Payout details and checkout method" back />
      <main className="mx-auto w-full max-w-3xl px-4 py-5 md:px-8 md:py-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
          <div className="space-y-6">
            <section className="rounded-lg border border-border bg-card px-5 py-4">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                  <ShieldCheck size={18} />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-foreground">
                    {ready ? "Ready to fund escrow" : "Finish setup before funding escrow"}
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    Funds are held in escrow and only released to talent when you approve the delivery.
                  </p>
                </div>
                <span className={`ml-auto shrink-0 rounded-md px-2 py-1 text-xs font-medium ${ready ? "bg-secondary/10 text-secondary" : "bg-muted text-muted-foreground"}`}>
                  {ready ? "Ready" : "Incomplete"}
                </span>
              </div>
            </section>

            <section className="rounded-lg border border-border bg-card">
              <div className="border-b border-border px-5 py-4">
                <h2 className="text-base font-semibold tracking-tight text-foreground">Checkout method</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Used when you fund a gig with a card or transfer.
                </p>
              </div>
              <div className="grid gap-3 p-5 sm:grid-cols-2">
                {GATEWAYS.map((option) => {
                  const active = gateway === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        setGateway(option.id);
                        saveGateway.mutate(option.id);
                      }}
                      disabled={busy}
                      className={`rounded-lg border p-4 text-left transition-colors ${
                        active
                          ? "border-secondary/40 bg-secondary/5"
                          : "border-border bg-background hover:bg-muted/30"
                      }`}
                    >
                      <span className="flex items-center justify-between gap-3">
                        <span className="text-sm font-semibold text-foreground">{option.label}</span>
                        {active ? <CheckCircle size={16} weight="fill" className="text-secondary" /> : <span className="size-4 rounded-full border border-border" />}
                      </span>
                      <span className="mt-1 block text-sm text-muted-foreground">{option.hint}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="rounded-lg border border-border bg-card">
              <div className="border-b border-border px-5 py-4">
                <h2 className="text-base font-semibold tracking-tight text-foreground">Payout details</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Used for refunds and, for talent, for payouts of released escrow.
                </p>
              </div>

              <div className="border-b border-border px-5 py-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setKind("bank_transfer")}
                    className={`inline-flex h-10 items-center justify-center gap-2 rounded-md border text-sm font-medium transition-colors ${
                      kind === "bank_transfer" ? "border-primary/30 bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:bg-muted/30"
                    }`}
                  >
                    <Bank size={16} /> Bank account
                  </button>
                  <button
                    type="button"
                    onClick={() => setKind("mobile_money")}
                    className={`inline-flex h-10 items-center justify-center gap-2 rounded-md border text-sm font-medium transition-colors ${
                      kind === "mobile_money" ? "border-primary/30 bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:bg-muted/30"
                    }`}
                  >
                    <DeviceMobile size={16} /> Mobile money
                  </button>
                </div>
              </div>

              <form
                className="space-y-5 px-5 py-5"
                onSubmit={(event) => {
                  event.preventDefault();
                  addMethod.mutate();
                }}
              >
                <div className="space-y-1.5">
                  <Label htmlFor="country" className="text-sm font-medium">Country</Label>
                  <select
                    id="country"
                    className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20"
                    value={form.country}
                    onChange={(event) => setForm((prev) => ({ ...prev, country: event.target.value }))}
                  >
                    {COUNTRIES.map((country) => (
                      <option key={country} value={country}>
                        {country}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="account_name" className="text-sm font-medium">Account holder name</Label>
                  <Input
                    id="account_name"
                    value={form.account_name}
                    maxLength={120}
                    placeholder="As it appears on the account"
                    className="h-11 rounded-md bg-background"
                    onChange={(event) => setForm((prev) => ({ ...prev, account_name: event.target.value }))}
                  />
                </div>

                {kind === "bank_transfer" ? (
                  <>
                    <div className="space-y-1.5">
                      <Label htmlFor="bank_name" className="text-sm font-medium">Bank name</Label>
                      <Input
                        id="bank_name"
                        value={form.bank_name}
                        maxLength={80}
                        placeholder="e.g. Access Bank"
                        className="h-11 rounded-md bg-background"
                        onChange={(event) => setForm((prev) => ({ ...prev, bank_name: event.target.value }))}
                      />
                    </div>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="account_number" className="text-sm font-medium">Account number</Label>
                        <Input
                          id="account_number"
                          inputMode="numeric"
                          value={form.account_number}
                          maxLength={20}
                          placeholder="0123456789"
                          className="h-11 rounded-md bg-background tnum"
                          onChange={(event) => setForm((prev) => ({ ...prev, account_number: event.target.value }))}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="bank_code" className="text-sm font-medium">Bank code <span className="font-normal text-muted-foreground">(optional)</span></Label>
                        <Input
                          id="bank_code"
                          value={form.bank_code}
                          maxLength={12}
                          placeholder="e.g. 044"
                          className="h-11 rounded-md bg-background tnum"
                          onChange={(event) => setForm((prev) => ({ ...prev, bank_code: event.target.value }))}
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="space-y-1.5">
                    <Label htmlFor="phone_number" className="text-sm font-medium">Mobile money number</Label>
                    <Input
                      id="phone_number"
                      inputMode="tel"
                      value={form.phone_number}
                      maxLength={16}
                      placeholder="+2348012345678"
                      className="h-11 rounded-md bg-background tnum"
                      onChange={(event) => setForm((prev) => ({ ...prev, phone_number: event.target.value }))}
                    />
                  </div>
                )}

                <div className="border-t border-border pt-5">
                  <Button type="submit" className="h-11 rounded-md px-5" disabled={busy}>
                    {addMethod.isPending ? "Saving…" : "Save details"}
                  </Button>
                </div>
              </form>
            </section>

            <section className="rounded-lg border border-border bg-card">
              <div className="border-b border-border px-5 py-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold tracking-tight text-foreground">Saved methods</h2>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Manage the accounts you’ve added.</p>
                  </div>
                  <span className="tnum text-sm text-muted-foreground">{methods.length}</span>
                </div>
              </div>
              <div className="divide-y divide-border">
                {isLoading ? (
                  <p className="px-5 py-5 text-sm text-muted-foreground">Loading…</p>
                ) : methods.length ? (
                  methods.map((item) => (
                    <article key={item.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-foreground">
                            {item.method === "mobile_money" ? "Mobile money" : (item.bank_name ?? "Bank account")}
                          </p>
                          {item.is_default ? (
                            <span className="rounded-md bg-secondary/10 px-2 py-0.5 text-[11px] font-medium text-secondary">
                              Default
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {item.account_name} <span className="text-border">/</span>{" "}
                          <span className="tnum">
                            {item.method === "mobile_money" ? (item.phone_number ?? "") : maskAccount(item.account_number)}
                          </span>
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">{item.country ?? "-"}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {!item.is_default ? (
                          <Button
                            variant="outline"
                            className="h-9 rounded-md bg-background px-3 text-xs"
                            disabled={busy}
                            onClick={() => setDefault.mutate(item.id)}
                          >
                            Make default
                          </Button>
                        ) : null}
                        <Button
                          variant="outline"
                          size="icon"
                          className="size-9 rounded-md bg-background"
                          aria-label="Remove payment details"
                          disabled={busy}
                          onClick={() => removeMethod.mutate(item.id)}
                        >
                          <Trash size={15} />
                        </Button>
                      </div>
                    </article>
                  ))
                ) : (
                  <p className="px-5 py-8 text-sm text-muted-foreground">
                    No payment details yet. Add a bank account or mobile money number above.
                  </p>
                )}
              </div>
            </section>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">You can update these details later.</p>
              <Button
                className="h-11 rounded-md px-5"
                disabled={!ready}
                onClick={() => {
                  void navigate({ to: "/proposals" });
                }}
              >
                Continue to fund a gig
              </Button>
            </div>
          </div>

          <aside className="space-y-4">
            <div className="rounded-lg border border-border bg-card p-5">
              <h2 className="text-sm font-semibold text-foreground">How this works</h2>
              <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
                <li className="flex gap-3">
                  <span className="tnum mt-0.5 text-xs text-foreground">01</span>
                  <span className="leading-relaxed">Choose the checkout method you’ll use to fund escrow.</span>
                </li>
                <li className="flex gap-3">
                  <span className="tnum mt-0.5 text-xs text-foreground">02</span>
                  <span className="leading-relaxed">Add a bank account or mobile money number for payouts and refunds.</span>
                </li>
                <li className="flex gap-3">
                  <span className="tnum mt-0.5 text-xs text-foreground">03</span>
                  <span className="leading-relaxed">When a gig is ready, fund escrow. The money is released only after you approve delivery.</span>
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </main>
    </AppShell>
  );
}

function maskAccount(value: string | null) {
  if (!value) return "";
  return `•••• ${value.slice(-4)}`;
}
