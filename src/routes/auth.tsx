import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { signIn, signUp } from "@/lib/auth.functions";
import { useAuth } from "@/hooks/useAuth";
import logoImg from "@/assets/afrixa-wordmark.png";
import { COUNTRIES } from "@/lib/afrixa";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Search = { mode?: "signin" | "signup" };

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const mode = search["mode"];
    return mode === "signup" || mode === "signin" ? { mode } : {};
  },
  head: () => ({
    meta: [
      { title: "Sign in to Afrixa" },
      {
        name: "description",
        content:
          "Create your Afrixa account or sign in to access verified African talent opportunities and secure escrow payments.",
      },
      { property: "og:title", content: "Sign in to Afrixa" },
      {
        property: "og:description",
        content: "Create your Afrixa account to find or hire verified African talent.",
      },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { mode } = Route.useSearch();
  const navigate = useNavigate();
  const { user, loading, profile, refreshProfile } = useAuth();
  const [isSignUp, setIsSignUp] = useState(mode === "signup");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [accountType, setAccountType] = useState<"individual" | "organization">("individual");
  const [orgName, setOrgName] = useState("");
  const [errorText, setErrorText] = useState("");

  useEffect(() => {
    if (loading || !user || !profile) return;
    navigate({ to: profile.onboarding_complete ? "/home" : "/onboarding" });
  }, [loading, user, profile, navigate]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setErrorText("");
    try {
      if (isSignUp) {
        if (!agreed) {
          toast.error("Please accept the Terms of Service to continue.");
          return;
        }
        await signUp({
          data: {
            email: email.trim(),
            password,
            fullName,
            role: accountType === "organization" ? "client" : "talent",
            country: country || undefined,
          },
        });
        toast.success("Account created. Let's set up your profile.");
        await refreshProfile();
        // Full navigation so the new session cookie is applied before the guard runs.
        window.location.assign("/onboarding");
        return;
      }
      await signIn({ data: { email: email.trim(), password } });
      await refreshProfile();
      window.location.assign("/home");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Something went wrong";
      setErrorText(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }


  return (
    <div className="mx-auto min-h-screen w-full max-w-md bg-background md:max-w-xl lg:my-8 lg:grid lg:min-h-[calc(100vh-4rem)] lg:max-w-6xl lg:grid-cols-[0.85fr_1.15fr] lg:overflow-hidden lg:rounded-3xl lg:border lg:border-border lg:shadow-card">
      <div className="surface-hero px-6 pb-8 pt-8 text-primary-foreground lg:flex lg:flex-col lg:justify-center lg:px-12 lg:py-16">
        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="inline-flex h-10 shrink-0 items-center rounded-full border border-white/20 bg-white/10 px-3 text-xs font-semibold text-white/85 transition-colors hover:bg-white/20"
          >
            ← <span className="ml-1.5">Back</span>
          </Link>
          <Link
            to="/"
            aria-label="Afrixa home"
            className="inline-flex h-14 items-center rounded-2xl bg-white px-4 shadow-card"
          >
            <img src={logoImg} alt="Afrixa" width={430} height={143} className="h-10 w-auto" />
          </Link>
        </div>
        <h1 className="mt-5 text-[28px] font-bold leading-tight lg:mt-8 lg:text-4xl">
          {isSignUp ? "Create your account" : "Welcome back"}
        </h1>
        <p className="mt-2 text-sm text-white/70">
          {isSignUp
            ? "One account for jobs, gigs and secure escrow payments."
            : "Sign in to continue where you left off."}
        </p>
      </div>

      <form
        onSubmit={submit}
        className="space-y-4 px-6 py-8 lg:flex lg:flex-col lg:justify-center lg:px-16 lg:py-12"
      >
        {isSignUp ? (
          <div className="flex gap-1 rounded-full border border-border bg-card p-1">
            {(["individual", "organization"] as const).map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => setAccountType(kind)}
                className={`flex-1 rounded-full py-2 text-xs font-semibold ${
                  accountType === kind
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground"
                }`}
              >
                {kind === "individual" ? "Individual" : "Organization"}
              </button>
            ))}
          </div>
        ) : null}

        {isSignUp && accountType === "organization" ? (
          <div className="space-y-1.5">
            <Label htmlFor="orgName">Organization name</Label>
            <Input
              id="orgName"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="Afrixa Technologies Ltd"
              required
              className="h-12 bg-card"
            />
          </div>
        ) : null}

        {isSignUp ? (
          <div className="space-y-1.5">
            <Label htmlFor="fullName">
              {accountType === "organization" ? "Your full name (account admin)" : "Full Name"}
            </Label>
            <Input
              id="fullName"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Taiye Abubakar"
              required
              className="h-12 bg-card"
            />
          </div>
        ) : null}

        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@email.com"
            required
            className="h-12 bg-card"
          />
        </div>

        {isSignUp ? (
          <div className="space-y-1.5">
            <Label>Country</Label>
            <Select value={country} onValueChange={setCountry}>
              <SelectTrigger className="h-12 bg-card">
                <SelectValue placeholder="Select your country" />
              </SelectTrigger>
              <SelectContent>
                {COUNTRIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}

        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
            minLength={6}
            className="h-12 bg-card"
          />
        </div>

        {isSignUp ? (
          <label className="flex items-start gap-2.5 text-xs text-muted-foreground">
            <Checkbox
              checked={agreed}
              onCheckedChange={(v) => setAgreed(v === true)}
              className="mt-0.5"
            />
            <span>I agree to the Terms of Service and Privacy Policy</span>
          </label>
        ) : null}

        {errorText ? (
          <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs font-medium text-destructive">
            {errorText}
          </p>
        ) : null}

        <Button type="submit" disabled={busy} className="h-12 w-full text-sm font-semibold">
          {busy ? "Please wait…" : isSignUp ? "Create Account" : "Sign In"}
        </Button>

        <p className="pt-2 text-center text-xs text-muted-foreground">
          {isSignUp ? "Already have an account?" : "New to Afrixa?"}{" "}
          <button
            type="button"
            onClick={() => setIsSignUp((v) => !v)}
            className="font-semibold text-secondary underline"
          >
            {isSignUp ? "Sign In" : "Create one"}
          </button>
        </p>
      </form>
    </div>
  );
}
