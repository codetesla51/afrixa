import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { Briefcase, UserFocus } from "@phosphor-icons/react";

import { saveOnboarding } from "@/lib/workspace.functions";
import { useAuth } from "@/hooks/useAuth";
import { COUNTRIES, EXPERIENCE_LEVELS, LANGUAGES, SKILLS } from "@/lib/afrixa";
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
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({
    meta: [
      { title: "Set up your Afrixa profile" },
      {
        name: "description",
        content:
          "Tell Afrixa whether you're hiring or looking for work, then complete your profile to unlock matched opportunities.",
      },
      { property: "og:title", content: "Set up your Afrixa profile" },
      {
        property: "og:description",
        content: "Complete onboarding to get matched with verified opportunities on Afrixa.",
      },
    ],
  }),
  component: OnboardingPage,
});

const CLIENT_TYPES = ["Startup", "Agency", "Enterprise", "Individual", "NGO / Non-profit"];

function OnboardingPage() {
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [role, setRole] = useState<"talent" | "client" | null>(profile?.role ?? null);
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [country, setCountry] = useState(profile?.country ?? "");
  const [headline, setHeadline] = useState(profile?.headline ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [primarySkill, setPrimarySkill] = useState(profile?.primary_skill ?? "");
  const [years, setYears] = useState(profile?.years_experience ?? "");
  const [languages, setLanguages] = useState<string[]>(profile?.languages ?? ["English"]);
  const [businessName, setBusinessName] = useState(profile?.business_name ?? "");
  const [clientType, setClientType] = useState(profile?.client_type ?? "");
  const [busy, setBusy] = useState(false);

  function toggleLanguage(language: string) {
    setLanguages((current) =>
      current.includes(language)
        ? current.filter((item) => item !== language)
        : [...current, language],
    );
  }

  function strength() {
    const checks = [
      Boolean(fullName),
      Boolean(country),
      Boolean(role === "talent" ? headline : businessName),
      Boolean(bio),
      Boolean(role === "talent" ? primarySkill : clientType),
      languages.length > 0,
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }

  async function finish() {
    if (!user || !role) {
      toast.error("Your session is still loading. Try again in a moment.");
      return;
    }
    setBusy(true);
    try {
      await saveOnboarding({
        data: {
          role,
          full_name: fullName,
          country: country || null,
          headline: headline || null,
          bio: bio || null,
          primary_skill: role === "talent" ? primarySkill || null : null,
          years_experience: role === "talent" ? years || null : null,
          languages,
          business_name: role === "client" ? businessName || null : null,
          client_type: role === "client" ? clientType || null : null,
          profile_strength: strength(),
        },
      });
      // Wait for the session refetch so the auth guard sees onboarding_complete
      // before we navigate away, otherwise it bounces straight back here.
      await refreshProfile();
      toast.success("Profile ready. Welcome to Afrixa!");
      navigate({ to: "/home" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save your profile");
    } finally {
      setBusy(false);
    }
  }

  const steps = [
    { label: "How you’ll use Afrixa", hint: "Choose talent or hiring" },
    { label: "Your profile", hint: "Add the basics clients look for" },
  ] as const;

  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto grid min-h-dvh w-full max-w-6xl lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="hidden border-r border-border bg-card px-8 py-10 lg:flex lg:flex-col lg:justify-between">
          <div>
            <span className="font-display text-xl font-bold tracking-tight text-foreground">Afrixa</span>
            <p className="mt-8 text-xs font-medium text-muted-foreground">Setup</p>
            <ol className="mt-4 space-y-4">
              {steps.map((item, index) => {
                const state = index < step ? "done" : index === step ? "current" : "upcoming";
                return (
                  <li key={item.label} className="flex gap-3">
                    <span
                      className={cn(
                        "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md border text-[11px] font-semibold tnum",
                        state === "done" && "border-secondary/30 bg-secondary/10 text-secondary",
                        state === "current" && "border-primary/30 bg-primary text-primary-foreground",
                        state === "upcoming" && "border-border bg-muted text-muted-foreground",
                      )}
                    >
                      {index + 1}
                    </span>
                    <span className="min-w-0">
                      <span className={cn("block text-sm font-medium", state === "upcoming" ? "text-muted-foreground" : "text-foreground")}>
                        {item.label}
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{item.hint}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            You can change these details later from your profile.
          </p>
        </aside>

        <main className="px-4 py-6 md:px-8 md:py-10">
          <div className="mx-auto w-full max-w-2xl">
            <div className="mb-6 lg:mb-8">
              <p className="tnum text-xs font-medium text-muted-foreground">Step {step + 1} / {steps.length}</p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground md:text-3xl">
                {step === 0 ? "How will you use Afrixa?" : "Complete your profile"}
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
                {step === 0
                  ? "Choose the path that fits you now. You can switch later in settings."
                  : "A clear profile helps the right people find and trust you."}
              </p>
              <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-muted lg:hidden" aria-hidden>
                <div className="h-full bg-secondary transition-[width] duration-200" style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card">
              <div className="border-b border-border px-5 py-4">
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  {step === 0 ? "Choose your role" : role === "client" ? "Hiring details" : "Talent details"}
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {step === 0
                    ? "This sets up the right workspace for you."
                    : "Only the essentials for now. You can add more from your profile."}
                </p>
              </div>

              <div className="px-5 py-5">
                {step === 0 ? (
                  <div className="space-y-3">
                    <RoleCard
                      active={role === "talent"}
                      onClick={() => setRole("talent")}
                      title="I'm looking for work"
                      description="Find jobs, gigs, freelance projects, internships and grants."
                      icon={<UserFocus size={20} weight="bold" />}
                    />
                    <RoleCard
                      active={role === "client"}
                      onClick={() => setRole("client")}
                      title="I'm hiring talent"
                      description="Post roles and pay safely through escrow."
                      icon={<Briefcase size={20} weight="bold" />}
                    />
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="name" className="text-sm font-medium">Full name</Label>
                        <Input
                          id="name"
                          value={fullName}
                          onChange={(event) => setFullName(event.target.value)}
                          className="h-11 rounded-md bg-background"
                          placeholder="Your name"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-sm font-medium">Country</Label>
                        <Select value={country} onValueChange={setCountry}>
                          <SelectTrigger className="h-11 rounded-md bg-background">
                            <SelectValue placeholder="Select country" />
                          </SelectTrigger>
                          <SelectContent>
                            {COUNTRIES.map((item) => (
                              <SelectItem key={item} value={item}>
                                {item}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {role === "talent" ? (
                      <div className="grid gap-5 sm:grid-cols-2">
                        <div className="space-y-1.5 sm:col-span-2">
                          <Label htmlFor="headline" className="text-sm font-medium">Professional headline</Label>
                          <Input
                            id="headline"
                            value={headline}
                            onChange={(event) => setHeadline(event.target.value)}
                            placeholder="e.g. Senior product designer"
                            className="h-11 rounded-md bg-background"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-sm font-medium">Primary skill</Label>
                          <Select value={primarySkill} onValueChange={setPrimarySkill}>
                            <SelectTrigger className="h-11 rounded-md bg-background">
                              <SelectValue placeholder="Select your main skill" />
                            </SelectTrigger>
                            <SelectContent>
                              {SKILLS.map((item) => (
                                <SelectItem key={item} value={item}>
                                  {item}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-sm font-medium">Years of experience</Label>
                          <Select value={years} onValueChange={setYears}>
                            <SelectTrigger className="h-11 rounded-md bg-background">
                              <SelectValue placeholder="Select experience" />
                            </SelectTrigger>
                            <SelectContent>
                              {EXPERIENCE_LEVELS.map((item) => (
                                <SelectItem key={item} value={item}>
                                  {item}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    ) : (
                      <div className="grid gap-5 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor="business" className="text-sm font-medium">Business name</Label>
                          <Input
                            id="business"
                            value={businessName}
                            onChange={(event) => setBusinessName(event.target.value)}
                            placeholder="e.g. Afrixa Studios"
                            className="h-11 rounded-md bg-background"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-sm font-medium">Organisation type</Label>
                          <Select value={clientType} onValueChange={setClientType}>
                            <SelectTrigger className="h-11 rounded-md bg-background">
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                            <SelectContent>
                              {CLIENT_TYPES.map((item) => (
                                <SelectItem key={item} value={item}>
                                  {item}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <Label htmlFor="bio" className="text-sm font-medium">About</Label>
                      <Textarea
                        id="bio"
                        value={bio}
                        onChange={(event) => setBio(event.target.value)}
                        rows={4}
                        placeholder={
                          role === "talent"
                            ? "Share what you do and the results you deliver."
                            : "Tell talent about your company and what you're building."
                        }
                        className="rounded-md bg-background"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Languages</Label>
                      <div className="flex flex-wrap gap-2">
                        {LANGUAGES.map((language) => {
                          const active = languages.includes(language);
                          return (
                            <button
                              key={language}
                              type="button"
                              onClick={() => toggleLanguage(language)}
                              className={cn(
                                "rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors",
                                active
                                  ? "border-secondary/40 bg-secondary/10 text-secondary"
                                  : "border-border bg-background text-muted-foreground hover:bg-muted/30 hover:text-foreground",
                              )}
                            >
                              {language}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="rounded-lg border border-border bg-background px-4 py-4">
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="font-medium text-foreground">Profile strength</span>
                        <span className="tnum text-muted-foreground">{strength()}%</span>
                      </div>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full bg-secondary transition-[width] duration-200"
                          style={{ width: `${strength()}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                {step === 0 ? (
                  <>
                    <p className="text-sm text-muted-foreground">Select an option to continue.</p>
                    <Button className="h-11 rounded-md px-5" disabled={!role} onClick={() => setStep(1)}>
                      Continue
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="outline" className="h-11 rounded-md bg-background px-5" onClick={() => setStep(0)}>
                      Back
                    </Button>
                    <Button className="h-11 rounded-md px-5" disabled={busy || !fullName} onClick={finish}>
                      {busy ? "Saving…" : "Finish setup"}
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

function RoleCard({
  active,
  onClick,
  title,
  description,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  description: string;
  icon: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-start gap-4 rounded-lg border p-4 text-left transition-colors",
        active ? "border-secondary/40 bg-secondary/5" : "border-border bg-background hover:bg-muted/30",
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-md border",
          active ? "border-secondary/30 bg-secondary/10 text-secondary" : "border-border bg-muted text-muted-foreground",
        )}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-foreground">{title}</span>
        <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{description}</span>
      </span>
      <span
        className={cn(
          "mt-1 flex size-4 shrink-0 items-center justify-center rounded-full border",
          active ? "border-secondary bg-secondary" : "border-input bg-card",
        )}
        aria-hidden
      >
        {active ? <span className="size-1.5 rounded-full bg-secondary-foreground" /> : null}
      </span>
    </button>
  );
}
