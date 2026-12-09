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
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { mode } = Route.useSearch();
  const { user, profile, loading, refreshProfile } = useAuth();
  const [isSignUp, setIsSignUp] = useState(mode === "signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<"talent" | "client">("talent");
  const [country, setCountry] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (mode) setIsSignUp(mode === "signup");
  }, [mode]);

  useEffect(() => {
    if (loading || !user) return;
    if (profile?.onboarding_complete) {
      void navigate({ to: profile.role === "client" ? "/explore" : "/home" });
    } else {
      void navigate({ to: "/onboarding" });
    }
  }, [loading, user, profile, navigate]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (isSignUp) {
        await signUp({ data: { email, password, fullName, role, country: country || undefined } });
        toast.success("Account created");
      } else {
        await signIn({ data: { email, password } });
        toast.success("Signed in");
      }
      refreshProfile();
      await navigate({ to: "/onboarding" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <aside className="surface-hero hidden flex-col justify-between p-10 lg:flex xl:p-12">
        <Link to="/" aria-label="Afrixa home" className="inline-flex w-fit">
          <img
            src={logoImg}
            alt="Afrixa"
            className="h-8 w-auto object-contain brightness-0 invert"
          />
        </Link>

        <div className="max-w-md">
          <h1 className="text-4xl font-semibold leading-[1.02] tracking-tight xl:text-5xl">
            Your future starts here.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-primary-foreground/75">
            Verified work, escrow-protected payments and clients who value African talent.
          </p>
          <ul className="mt-8 divide-y divide-primary-foreground/15 border-y border-primary-foreground/15 text-sm text-primary-foreground/80">
            <li className="py-3">Jobs, gigs and contracts across 54 countries</li>
            <li className="py-3">Get paid in your own currency</li>
            <li className="py-3">Money released only when work is approved</li>
          </ul>

          <div className="mt-8 rounded-xl border border-primary-foreground/15 bg-primary-foreground/[0.06] p-4">
            <div className="flex items-center justify-between text-[11px] text-primary-foreground/60">
              <span>In escrow right now</span>
              <span className="tnum">Secured</span>
            </div>
            <p className="tnum mt-1 text-2xl text-gold">$2,400</p>
            <div className="mt-3 h-1 overflow-hidden rounded-full bg-primary-foreground/15">
              <div className="h-full w-2/3 rounded-full bg-gold" />
            </div>
            <p className="mt-2 text-[11px] text-primary-foreground/55">
              Brand identity / Lagos / funded before kickoff
            </p>
          </div>
        </div>

        <p className="text-xs text-primary-foreground/50">
          Afrixa / Connect. Discover. Work. Grow. Earn.
        </p>
      </aside>

      <main className="flex items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-8 inline-flex lg:hidden">
            <img src={logoImg} alt="Afrixa" className="h-8 w-auto" />
          </Link>

          <div className="grid grid-cols-2 border-b border-border">
            <button
              type="button"
              onClick={() => setIsSignUp(false)}
              className={[
                "border-b-2 py-2.5 text-sm font-semibold transition-colors",
                isSignUp ? "border-transparent text-muted-foreground" : "border-gold text-foreground",
              ].join(" ")}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => setIsSignUp(true)}
              className={[
                "border-b-2 py-2.5 text-sm font-semibold transition-colors",
                isSignUp ? "border-gold text-foreground" : "border-transparent text-muted-foreground",
              ].join(" ")}
            >
              Create account
            </button>
          </div>

          <h1 className="mt-7 text-2xl font-semibold tracking-tight">
            {isSignUp ? "Join Afrixa" : "Welcome back"}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {isSignUp ? "Find work or hire talent across Africa." : "Sign in to continue."}
          </p>

          <form onSubmit={onSubmit} className="mt-6 space-y-4 rounded-xl border border-border bg-card p-5 md:p-6">
            {isSignUp && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="fullName">Full name</Label>
                  <Input
                    id="fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    className="h-11"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>I am a</Label>
                    <Select value={role} onValueChange={(v) => setRole(v as "talent" | "client")}>
                      <SelectTrigger className="h-11">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="talent">Talent / Freelancer</SelectItem>
                        <SelectItem value="client">Client / Hiring</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Country</Label>
                    <Select value={country} onValueChange={setCountry}>
                      <SelectTrigger className="h-11">
                        <SelectValue placeholder="Select country" />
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
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-11"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="h-11"
              />
            </div>

            <Button type="submit" className="h-11 w-full" disabled={submitting}>
              {submitting ? "Please wait…" : isSignUp ? "Create account" : "Sign in"}
            </Button>
          </form>

          <div className="mt-5 rounded-xl border border-dashed border-border px-4 py-3">
            <p className="text-xs font-medium">Reviewing the demo?</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Tap an account to fill the form.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {[
                { label: "Talent demo", email: "demo@afrixa.com" },
                { label: "Client demo", email: "client@afrixa.com" },
              ].map((demo) => (
                <button
                  key={demo.email}
                  type="button"
                  onClick={() => {
                    setIsSignUp(false);
                    setEmail(demo.email);
                    setPassword("afrixa123");
                  }}
                  className="rounded-md border border-border bg-muted/40 px-2.5 py-1.5 text-[11px] font-medium transition-colors hover:border-secondary/40 hover:bg-muted"
                >
                  {demo.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
