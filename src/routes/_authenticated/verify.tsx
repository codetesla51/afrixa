import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { IdentificationCard, SealCheck, Clock, XCircle } from "@phosphor-icons/react";
import { toast } from "sonner";

import { AppShell, ScreenHeader } from "@/components/afrixa/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { uploadUserFile } from "@/lib/uploads";
import { getLatestVerification, submitVerification } from "@/lib/workspace.functions";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/_authenticated/verify")({
  head: () => ({
    meta: [
      { title: "Verify your identity - Afrixa" },
      { name: "description", content: "Verify your Afrixa account with your NIN or a government-issued ID." },
      { property: "og:title", content: "Verify your identity - Afrixa" },
      { property: "og:description", content: "Get a verified badge with NIN, passport, driver's licence or CAC." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: VerifyPage,
});

const ID_TYPES = [
  { value: "nin", label: "NIN (National Identity Number)" },
  { value: "passport", label: "International passport" },
  { value: "drivers_license", label: "Driver's licence" },
  { value: "voters_card", label: "Voter's card" },
  { value: "cac", label: "CAC certificate (organizations)" },
] as const;

const MAX = 10 * 1024 * 1024;

async function uploadPrivate(userId: string, file: File) {
  return await uploadUserFile("verifications", userId, file);
}

function VerifyPage() {
  const { user, profile } = useAuth();
  const qc = useQueryClient();
  const isOrg = profile?.client_type === "Organization";
  const [idType, setIdType] = useState<string>(isOrg ? "cac" : "nin");
  const [idNumber, setIdNumber] = useState("");
  const [fullName, setFullName] = useState(profile?.business_name || profile?.full_name || "");
  const [doc, setDoc] = useState<File | null>(null);
  const [selfie, setSelfie] = useState<File | null>(null);

  const { data: latest, isLoading } = useQuery({
    queryKey: ["verification", user?.id],
    enabled: Boolean(user?.id),
    queryFn: () => getLatestVerification(),
  });

  const submit = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Please sign in");
      const digits = idNumber.replace(/\s/g, "");
      if (idType === "nin" && !/^\d{11}$/.test(digits)) throw new Error("NIN must be 11 digits.");
      if (digits.length < 4) throw new Error("Enter your ID number.");
      if (!fullName.trim()) throw new Error("Enter the name on your ID.");
      if (!doc) throw new Error("Upload a photo or scan of your ID.");
      if (doc.size > MAX || (selfie && selfie.size > MAX)) throw new Error("Files must be 10MB or smaller.");
      const document_path = await uploadPrivate(user.id, doc);
      const selfie_path = selfie ? await uploadPrivate(user.id, selfie) : null;
      await submitVerification({
        data: {
          idType,
          idNumberLast4: digits.slice(-4),
          fullName: fullName.trim(),
          documentPath: document_path,
          selfiePath: selfie_path,
        },
      });
    },
    onSuccess: () => {
      toast.success("Submitted - we'll review your ID shortly.");
      qc.invalidateQueries({ queryKey: ["verification"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const status = profile?.verified ? "approved" : latest?.status;
  const stepState = (step: "details" | "documents" | "review") => {
    if (status === "approved") return "done" as const;
    if (status === "pending") return step === "review" ? ("current" as const) : ("done" as const);
    if (step === "review") return "upcoming" as const;
    const detailsReady = idNumber.trim().length > 0 && fullName.trim().length > 0;
    const docsReady = Boolean(doc);
    if (step === "details") return detailsReady ? ("done" as const) : ("current" as const);
    if (step === "documents") return docsReady ? ("done" as const) : detailsReady ? ("current" as const) : ("upcoming" as const);
    return "upcoming" as const;
  };

  return (
    <AppShell>
      <ScreenHeader title="Verify identity" subtitle="Confirm who you are to earn a verified badge" back />
      <main className="mx-auto w-full max-w-3xl px-4 py-5 md:px-8 md:py-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
          <div className="space-y-6">
            {isLoading ? null : status === "approved" ? (
              <StatusCard
                icon={<SealCheck size={20} weight="fill" />}
                tone="success"
                title="Identity verified"
                text="Your verified badge is visible on your profile and posts."
              />
            ) : status === "pending" ? (
              <StatusCard
                icon={<Clock size={20} />}
                tone="neutral"
                title="Review in progress"
                text={`Your ${ID_TYPES.find((t) => t.value === latest?.id_type)?.label ?? "ID"} ending ${latest?.id_number_last4 ?? "----"} is being checked. Reviews usually take 1-2 business days.`}
              />
            ) : status === "rejected" ? (
              <StatusCard
                icon={<XCircle size={20} />}
                tone="danger"
                title="Verification not approved"
                text={latest?.review_note || "Please resubmit a clear photo of a valid ID."}
              />
            ) : null}

            <section className="rounded-lg border border-border bg-card">
              <div className="border-b border-border px-5 py-4">
                <h2 className="text-base font-semibold tracking-tight text-foreground">Verification steps</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Complete the details below. Your documents are stored privately.
                </p>
              </div>
              <ol className="divide-y divide-border">
                <StepRow
                  number="1"
                  title="ID details"
                  description="Choose an ID type and enter the name and number exactly as shown."
                  state={stepState("details")}
                />
                <StepRow
                  number="2"
                  title="Document upload"
                  description={idType === "cac" ? "Upload a clear CAC certificate." : "Upload a clear photo or scan. A selfie with your ID is optional but can speed up review."}
                  state={stepState("documents")}
                />
                <StepRow
                  number="3"
                  title="Review"
                  description="We confirm your details and add the verified badge to your profile."
                  state={stepState("review")}
                />
              </ol>
            </section>

            {status !== "approved" && status !== "pending" ? (
              <section className="rounded-lg border border-border bg-card">
                <div className="border-b border-border px-5 py-4">
                  <h2 className="text-base font-semibold tracking-tight text-foreground">Submit verification</h2>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    Use a valid government-issued ID. We only keep the last 4 digits of your ID number.
                  </p>
                </div>
                <form
                  className="space-y-5 px-5 py-5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    submit.mutate();
                  }}
                >
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="id-type" className="text-sm font-medium">ID type</Label>
                      <select
                        id="id-type"
                        value={idType}
                        onChange={(e) => setIdType(e.target.value)}
                        className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20"
                      >
                        {ID_TYPES.map((t) => (
                          <option key={t.value} value={t.value}>{t.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="id-number" className="text-sm font-medium">
                        {idType === "nin" ? "NIN" : idType === "cac" ? "RC / BN number" : "ID number"}
                      </Label>
                      <Input
                        id="id-number"
                        value={idNumber}
                        onChange={(e) => setIdNumber(e.target.value)}
                        inputMode={idType === "nin" ? "numeric" : "text"}
                        placeholder={idType === "nin" ? "11-digit NIN" : "Document number"}
                        className="h-11 rounded-md bg-background"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="id-name" className="text-sm font-medium">
                        {idType === "cac" ? "Registered business name" : "Full name on ID"}
                      </Label>
                      <Input
                        id="id-name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="h-11 rounded-md bg-background"
                      />
                    </div>
                  </div>

                  <div className="border-t border-border pt-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <FilePick
                        label={idType === "cac" ? "CAC certificate" : "ID document (front)"}
                        file={doc}
                        onPick={setDoc}
                        accept="image/*,application/pdf"
                        hint="JPG, PNG or PDF / up to 10MB"
                      />
                      {idType !== "cac" ? (
                        <FilePick
                          label="Selfie holding your ID"
                          file={selfie}
                          onPick={setSelfie}
                          accept="image/*"
                          hint="Optional / JPG or PNG / up to 10MB"
                        />
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <Link to="/profile" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
                      Back to profile
                    </Link>
                    <Button type="submit" className="h-11 rounded-md px-5" disabled={submit.isPending}>
                      {submit.isPending ? "Submitting…" : "Submit for verification"}
                    </Button>
                  </div>
                </form>
              </section>
            ) : (
              <div className="flex items-center justify-between rounded-lg border border-border bg-card px-5 py-4">
                <p className="text-sm text-muted-foreground">Need to manage your account?</p>
                <Link to="/profile" className="text-sm font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground">
                  Back to profile
                </Link>
              </div>
            )}
          </div>

          <aside className="space-y-4">
            <div className="rounded-lg border border-border bg-card p-5">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                  <IdentificationCard size={18} />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-foreground">Why verification matters</h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Verified members get a visible badge on their profile and posts. It helps clients trust who they are hiring and helps talent stand out.
                  </p>
                </div>
              </div>
              <div className="mt-4 border-t border-border pt-4">
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex gap-2"><span className="mt-1.5 size-1 shrink-0 rounded-full bg-secondary" />Documents are stored privately.</li>
                  <li className="flex gap-2"><span className="mt-1.5 size-1 shrink-0 rounded-full bg-secondary" />Only the last 4 digits of your ID number are kept on file.</li>
                  <li className="flex gap-2"><span className="mt-1.5 size-1 shrink-0 rounded-full bg-secondary" />Reviews usually take 1-2 business days.</li>
                </ul>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </AppShell>
  );
}

function StepRow({
  number,
  title,
  description,
  state,
}: {
  number: string;
  title: string;
  description: string;
  state: "done" | "current" | "upcoming";
}) {
  return (
    <li className="flex gap-4 px-5 py-4">
      <span
        className={[
          "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border text-xs font-semibold tnum",
          state === "done"
            ? "border-secondary/30 bg-secondary/10 text-secondary"
            : state === "current"
              ? "border-primary/30 bg-primary text-primary-foreground"
              : "border-border bg-muted text-muted-foreground",
        ].join(" ")}
        aria-hidden
      >
        {state === "done" ? <SealCheck size={14} weight="fill" /> : number}
      </span>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="text-sm font-medium text-foreground">{title}</p>
          <span className="text-xs text-muted-foreground">
            {state === "done" ? "Complete" : state === "current" ? "In progress" : "Pending"}
          </span>
        </div>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
    </li>
  );
}

function StatusCard({
  icon,
  title,
  text,
  tone,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  tone: "success" | "neutral" | "danger";
}) {
  const toneClass =
    tone === "success"
      ? "bg-secondary/10 text-secondary"
      : tone === "danger"
        ? "bg-destructive/10 text-destructive"
        : "bg-muted text-foreground";
  return (
    <div className="flex gap-3 rounded-lg border border-border bg-card p-4">
      <span className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md ${toneClass}`}>{icon}</span>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
      </div>
    </div>
  );
}

function FilePick({
  label,
  file,
  onPick,
  accept,
  hint,
}: {
  label: string;
  file: File | null;
  onPick: (f: File | null) => void;
  accept: string;
  hint: string;
}) {
  return (
    <label className="block cursor-pointer rounded-lg border border-dashed border-input bg-background p-4 transition-colors hover:bg-muted/30">
      <span className="block text-sm font-medium text-foreground">{label}</span>
      <span className="mt-1 block truncate text-sm text-muted-foreground">{file ? file.name : hint}</span>
      <span className="mt-3 inline-flex rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground">
        {file ? "Replace file" : "Choose file"}
      </span>
      <input type="file" accept={accept} className="hidden" onChange={(e) => onPick(e.target.files?.[0] ?? null)} />
    </label>
  );
}
