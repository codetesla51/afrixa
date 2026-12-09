import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  GlobeHemisphereWest,
  Lightning,
  ShieldCheck,
  Star,
  Wallet,
} from "@phosphor-icons/react";

import wordmarkImg from "@/assets/afrixa-wordmark.png";
import globeImg from "@/assets/afrixa-globe.png";
import walletImg from "@/assets/home-wallet-banner.jpg";
import networkImg from "@/assets/home-network-banner.jpg";
import opportunityImg from "@/assets/home-opportunity-banner.jpg";
import { getLandingOpportunities } from "@/lib/landing.functions";
import { OPPORTUNITY_STATS } from "@/lib/afrixa";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Afrixa - Hire African talent, paid on delivery" },
      {
        name: "description",
        content:
          "Afrixa connects verified African professionals with clients who fund escrow before work starts. Choose your rate, keep your currency and get paid on delivery.",
      },
      { property: "og:title", content: "Afrixa - Hire African talent, paid on delivery" },
      {
        property: "og:description",
        content:
          "Find verified work across 54 countries. Every job is funded in escrow before you start.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingPage,
});

const DISCIPLINES = [
  "Product design",
  "Engineering",
  "Data",
  "Growth",
  "Brand",
  "Finance",
  "Support",
  "Writing",
  "Nigeria",
  "Kenya",
  "Ghana",
  "South Africa",
  "Egypt",
  "Rwanda",
  "Morocco",
  "Senegal",
];

const STATS = [
  { value: 54, suffix: "", label: "Countries covered" },
  { value: 100, suffix: "%", label: "Funded before work" },
  { value: 8, suffix: "", label: "Payout currencies" },
  { value: 0, suffix: "", label: "Fees to join" },
];

const FAQ = [
  {
    question: "How does escrow work?",
    answer:
      "A client funds the full amount before work starts. You can see the money is held, deliver the work, and it releases to your balance when the client approves delivery.",
  },
  {
    question: "Who can join Afrixa?",
    answer:
      "Professionals living and working in any of the 54 African countries. Clients can hire from anywhere in the world.",
  },
  {
    question: "What does it cost?",
    answer:
      "Creating a profile and applying to work is free. Afrixa charges a small service fee when a payment is released from escrow.",
  },
  {
    question: "How do I get paid?",
    answer:
      "Choose a bank account or mobile money number in your country. Released payments land in your wallet, and you can withdraw in your local currency.",
  },
];

const STEPS = [
  {
    label: "Step 1",
    title: "Create a profile",
    body: "Add your skills, portfolio and rate. Verification takes minutes and unlocks higher paying work.",
    Icon: GlobeHemisphereWest,
  },
  {
    label: "Step 2",
    title: "Get hired",
    body: "Apply to jobs and gigs, or let clients find you in the talent directory by skill and country.",
    Icon: Lightning,
  },
  {
    label: "Step 3",
    title: "Deliver and get paid",
    body: "The client funded escrow before you started. Payment releases the moment they approve delivery.",
    Icon: Wallet,
  },
];

const TALENT_POINTS = [
  "Set your own rate and keep your currency",
  "Escrow is funded before work starts",
  "Matched to work that fits your skills",
];

const CLIENT_POINTS = [
  "Search verified professionals by skill",
  "Review proposals with samples and dates",
  "Release payment only when approved",
];

const TRUST_MARKS = ["AO", "KM", "TN", "BJ"];

function CountUp({ value, suffix }: { value: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);
  const started = useRef(false);

  // Paint the zero state before the first frame so the numbers count up
  // instead of flashing the final value and dropping back.
  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setShown(0);
  }, [value]);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(value);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || started.current) return;
        started.current = true;
        setShown(0);
        const start = performance.now();
        const duration = 900;

        const tick = (now: number) => {
          const progress = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          setShown(Math.round(value * eased));
          if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        observer.disconnect();
      },
      { threshold: 0.4 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [value]);

  return (
    <span ref={ref}>
      {shown}
      {suffix}
    </span>
  );
}

function LandingPage() {
  const { data: opportunities = [] } = useQuery({
    queryKey: ["landing-opportunities"],
    queryFn: () => getLandingOpportunities(),
    staleTime: 60_000,
  });

  const rows = opportunities.length
    ? opportunities.map((item) => ({
        key: item.id,
        title: item.title,
        meta: [item.company?.trim() || "Afrixa client", item.country ?? "Remote", item.kind].join(
          " / ",
        ),
        budget: item.budget,
      }))
    : OPPORTUNITY_STATS.map((stat) => ({
        key: stat.key,
        title: stat.label,
        meta: "Across Africa / Open now",
        budget: stat.value,
      }));

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-background">
      <div className="mx-auto w-full max-w-[1200px] border-x border-border bg-card">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-4 border-b border-border bg-card px-5 md:px-8">
          <Link to="/" aria-label="Afrixa home" className="inline-flex shrink-0 items-center">
            <img
              src={wordmarkImg}
              alt="Afrixa"
              width={430}
              height={143}
              className="h-7 w-auto object-contain md:h-8"
            />
          </Link>

          <nav className="hidden items-center gap-7 text-sm text-muted-foreground lg:flex">
            <a className="transition-colors hover:text-foreground" href="#work">
              Open work
            </a>
            <a className="transition-colors hover:text-foreground" href="#how">
              How it works
            </a>
            <a className="transition-colors hover:text-foreground" href="#escrow">
              Escrow
            </a>
            <a className="transition-colors hover:text-foreground" href="#talent">
              For talent
            </a>
            <a className="transition-colors hover:text-foreground" href="#faq">
              FAQ
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <details className="group relative lg:hidden">
              <summary className="flex h-9 cursor-pointer list-none items-center gap-1.5 rounded-md border border-border px-3 text-sm font-medium text-foreground/80 transition-colors hover:bg-muted [&::-webkit-details-marker]:hidden">
                Menu
                <span aria-hidden className="text-[10px] text-muted-foreground transition-transform group-open:rotate-180">
                  ▾
                </span>
              </summary>
              <nav className="fixed right-4 top-[68px] z-50 w-64 overflow-hidden rounded-lg border border-border bg-card p-1">
                {[
                  ["Open work", "#work"],
                  ["How it works", "#how"],
                  ["Escrow", "#escrow"],
                  ["For talent", "#talent"],
                  ["FAQ", "#faq"],
                ].map(([label, href]) => (
                  <a
                    key={href}
                    href={href}
                    onClick={(event) => {
                      const details = event.currentTarget.closest("details");
                      if (details) details.open = false;
                    }}
                    className="block rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    {label}
                  </a>
                ))}
              </nav>
            </details>

            <Link
              to="/auth"
              search={{ mode: "signin" }}
              className="hidden h-9 items-center rounded-md px-3 text-sm font-medium text-foreground/75 transition-colors hover:bg-muted hover:text-foreground sm:inline-flex"
            >
              Log in
            </Link>
            <Link
              to="/auth"
              search={{ mode: "signup" }}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Create account
              <ArrowUpRight size={15} weight="bold" />
            </Link>
          </div>
        </header>

        {/* Hero */}
        <section className="relative grid border-b border-border lg:grid-cols-[minmax(0,1.06fr)_minmax(0,0.94fr)]">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.5] [background-image:linear-gradient(to_right,var(--color-border)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-border)_1px,transparent_1px)] [background-size:64px_64px]"
          />

          <div className="relative flex min-w-0 flex-col justify-between gap-10 px-5 pb-10 pt-12 md:px-10 md:pb-14 md:pt-16">
            <div>
              <p className="hero-rise flex items-center gap-3 text-xs font-medium text-secondary md:text-sm">
                <span aria-hidden className="h-px w-8 bg-gold" />
                Escrow-funded hiring across 54 countries
              </p>

              <h1 className="mt-6 text-[clamp(2.9rem,7.6vw,5.25rem)] font-bold leading-[0.92] tracking-[-0.045em]">
                <span className="hero-line block overflow-hidden pb-1">
                  <span>Good work.</span>
                </span>
                <span className="hero-line block overflow-hidden pb-1">
                  <span>
                    Paid <span className="text-secondary">on time.</span>
                  </span>
                </span>
              </h1>

              <p className="hero-rise hero-rise-1 mt-6 max-w-lg text-base leading-relaxed text-muted-foreground md:text-lg">
                Afrixa connects verified African professionals with clients who fund escrow before
                work starts. You set the rate, you keep the currency, you get paid when you deliver.
              </p>

              <div className="hero-rise hero-rise-2 mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  to="/auth"
                  search={{ mode: "signup" }}
                  className="group inline-flex h-12 items-center justify-center gap-2 rounded-md bg-gold px-6 text-sm font-semibold text-gold-foreground transition-colors hover:bg-gold/90"
                >
                  Create a profile
                  <ArrowRight
                    size={16}
                    weight="bold"
                    className="transition-transform group-hover:translate-x-0.5"
                  />
                </Link>
                <Link
                  to="/auth"
                  search={{ mode: "signin" }}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-md border border-input px-6 text-sm font-semibold transition-colors hover:bg-muted"
                >
                  Browse open work
                </Link>
              </div>
            </div>

            <div className="hero-rise hero-rise-3 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-border pt-5">
              <div className="flex -space-x-2">
                {TRUST_MARKS.map((mark) => (
                  <span
                    key={mark}
                    className="grid size-8 place-items-center rounded-full border border-border bg-card text-[10px] font-semibold"
                  >
                    {mark}
                  </span>
                ))}
              </div>
              <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
                Verified designers, engineers and operators. Every profile checked before it goes
                live.
              </p>
              <span className="ml-auto flex items-center gap-1 text-xs font-semibold">
                <Star size={13} weight="fill" className="text-gold" />
                4.9 average rating
              </span>
            </div>
          </div>

          <div className="relative flex min-w-0 flex-col justify-between border-t border-border bg-primary px-5 py-8 text-primary-foreground md:px-10 lg:m-4 lg:ml-0 lg:rounded-xl lg:border-0">
            <div className="flex items-center justify-between gap-4 border-b border-primary-foreground/20 pb-3">
              <h2 className="text-sm font-semibold">The board</h2>
              <span className="tnum flex items-center gap-2 text-[11px] text-primary-foreground/60">
                <span aria-hidden className="relative flex size-1.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-gold opacity-70" />
                  <span className="relative inline-flex size-1.5 rounded-full bg-gold" />
                </span>
                live now
              </span>
            </div>

            <ul className="divide-y divide-primary-foreground/12">
              {rows.map((row, index) => (
                <li key={row.key}>
                  <Link
                    to="/auth"
                    search={{ mode: "signup" }}
                    className="group flex items-start justify-between gap-4 py-3.5 transition-transform hover:translate-x-0.5"
                  >
                    <span className="min-w-0">
                      <span className="flex items-baseline gap-2">
                        <span className="tnum text-[10px] text-primary-foreground/40">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="truncate text-sm font-semibold group-hover:text-gold">
                          {row.title}
                        </span>
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-primary-foreground/55">
                        {row.meta}
                      </span>
                    </span>
                    <span className="tnum shrink-0 text-xs font-medium text-gold">{row.budget}</span>
                  </Link>
                </li>
              ))}
            </ul>

            <Link
              to="/auth"
              search={{ mode: "signup" }}
              className="group mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-primary-foreground/30 text-sm font-semibold transition-colors hover:bg-primary-foreground/10"
            >
              See the full board
              <ArrowRight
                size={15}
                weight="bold"
                className="transition-transform group-hover:translate-x-0.5"
              />
            </Link>
          </div>
        </section>

        {/* Discipline slider */}
        <div className="relative border-b border-border bg-muted/50">
          <div
            aria-label="Browse roles on Afrixa"
            role="list"
            tabIndex={0}
            className="no-scrollbar flex snap-x snap-mandatory gap-2 overflow-x-auto px-5 py-3 md:px-8"
          >
            {DISCIPLINES.map((item) => (
              <span
                key={item}
                role="listitem"
                className="flex shrink-0 snap-start items-center gap-2 whitespace-nowrap rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-foreground/80"
              >
                <span aria-hidden className="size-1.5 rounded-full bg-gold" />
                {item}
              </span>
            ))}
          </div>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-muted/90 to-transparent md:w-16"
          />
        </div>

        {/* Numbers */}
        <section aria-label="Afrixa in numbers" className="reveal grid grid-cols-2 border-b border-border md:grid-cols-4">
          {STATS.map((stat, index) => (
            <div
              key={stat.label}
              className={[
                "px-5 py-6 md:px-8 md:py-7",
                index < 2 ? "border-b border-border md:border-b-0" : "",
                index % 2 === 0 ? "border-r border-border" : "",
                index < 3 ? "md:border-r md:border-border" : "",
              ].join(" ")}
            >
              <p className="tnum text-2xl font-medium tracking-tight md:text-3xl">
                <CountUp value={stat.value} suffix={stat.suffix} />
              </p>
              <p className="mt-1 text-xs text-muted-foreground md:text-sm">{stat.label}</p>
            </div>
          ))}
        </section>

        {/* Map band */}
        <div className="reveal relative border-b border-border">
          <img
            src={globeImg}
            alt="Golden pins marking open opportunities across Africa"
            className="h-36 w-full object-cover object-bottom md:h-52"
            loading="lazy"
          />
          <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-5 py-3 text-xs text-muted-foreground md:px-8">
            <span>Live opportunities marked across the continent.</span>
            <span className="tnum">4 regions / 54 countries</span>
          </div>
        </div>

        {/* Open work */}
        <section id="work" className="reveal border-b border-border">
          <div className="flex flex-wrap items-end justify-between gap-4 px-5 py-8 md:px-8 md:py-10">
            <div>
              <h2 className="text-2xl font-semibold md:text-3xl">Open work</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Filtered to roles funded before kickoff.
              </p>
            </div>
            <Link
              to="/auth"
              search={{ mode: "signup" }}
              className="group inline-flex h-10 items-center gap-2 rounded-md border border-input px-4 text-sm font-semibold transition-colors hover:bg-muted"
            >
              See all work
              <ArrowUpRight
                size={15}
                weight="bold"
                className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </Link>
          </div>

          <div className="hidden grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,0.7fr)_minmax(0,0.9fr)] gap-6 border-y border-border bg-muted px-8 py-2.5 text-[11px] font-medium text-muted-foreground md:grid">
            <span>Role</span>
            <span>Location</span>
            <span>Type</span>
            <span className="text-right">Budget</span>
          </div>

          <div className="divide-y divide-border">
            {opportunities.length > 0
              ? opportunities.map((item) => (
                  <Link
                    key={item.id}
                    to="/auth"
                    search={{ mode: "signup" }}
                    className="group relative grid gap-1 px-5 py-4 transition-colors hover:bg-muted md:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,0.7fr)_minmax(0,0.9fr)] md:items-center md:gap-6 md:px-8"
                  >
                    <span
                      aria-hidden
                      className="absolute inset-y-0 left-0 w-0 bg-gold transition-all group-hover:w-0.5"
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold transition-transform group-hover:translate-x-0.5 md:text-base">
                        {item.title}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                        {item.company ?? "Afrixa client"}
                      </span>
                    </span>
                    <span className="text-xs text-muted-foreground md:text-sm">
                      {item.country ?? "Remote"}
                    </span>
                    <span className="text-xs md:text-sm">{item.kind}</span>
                    <span className="tnum text-xs font-medium md:text-right md:text-sm">
                      {item.budget}
                    </span>
                  </Link>
                ))
              : OPPORTUNITY_STATS.map((stat) => (
                  <div
                    key={stat.key}
                    className="grid gap-1 px-5 py-4 md:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,0.7fr)_minmax(0,0.9fr)] md:items-center md:gap-6 md:px-8"
                  >
                    <span className="text-sm font-semibold md:text-base">{stat.label}</span>
                    <span className="text-xs text-muted-foreground md:text-sm">Across Africa</span>
                    <span className="text-xs md:text-sm">Open</span>
                    <span className="tnum text-xs font-medium md:text-right md:text-sm">
                      {stat.value}
                    </span>
                  </div>
                ))}
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="reveal border-b border-border px-5 py-12 md:px-8 md:py-16">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="text-2xl font-semibold leading-tight md:text-4xl">
                Built for African talent first.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground md:text-base">
                The supply side of Afrixa is African professionals only. International clients come
                here to hire, and they fund the work before it begins.
              </p>
            </div>
            <Link
              to="/auth"
              search={{ mode: "signup" }}
              className="inline-flex h-11 items-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Create a profile
              <ArrowRight size={15} weight="bold" />
            </Link>
          </div>

          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {STEPS.map(({ label, title, body, Icon }) => (
              <li
                key={title}
                className="flex flex-col rounded-lg border border-border bg-card p-6 transition-colors hover:border-secondary/50"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="tnum text-[11px] font-medium text-muted-foreground">{label}</span>
                  <span className="flex size-9 items-center justify-center rounded-full border border-border bg-muted text-secondary">
                    <Icon size={17} weight="bold" />
                  </span>
                </div>
                <h3 className="mt-6 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Escrow */}
        <section id="escrow" className="reveal border-b border-border">
          <div className="grid md:grid-cols-2">
            <div className="flex flex-col justify-center border-b border-border px-5 py-12 md:border-b-0 md:border-r md:px-8">
              <h2 className="max-w-md text-2xl font-semibold leading-tight md:text-3xl">
                Money moves after the work, not before it.
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground md:text-base">
                When a client hires you they fund the full amount into escrow. You can see it before
                you start, so you are not chasing invoices in week three.
              </p>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground md:text-base">
                Deliver the work, the client approves it, and the money leaves escrow to your
                balance. If something goes wrong, the dispute sits with Afrixa, not your bank.
              </p>

              <div className="relative mt-10">
                <div className="absolute inset-x-0 top-4 h-px bg-border">
                  <span aria-hidden className="flow-dot absolute -top-1 size-2 rounded-full bg-gold" />
                </div>
                <ol className="relative grid grid-cols-3 gap-3">
                  {[
                    ["Client funds", "Full amount"],
                    ["You deliver", "Milestones"],
                    ["Payment releases", "Local account"],
                  ].map(([title, detail]) => (
                    <li key={title} className="flex flex-col items-start">
                      <span className="flex size-8 items-center justify-center rounded-full border border-border bg-card">
                        <Check size={14} weight="bold" className="text-secondary" />
                      </span>
                      <span className="mt-3 text-sm font-semibold leading-tight">{title}</span>
                      <span className="mt-0.5 text-[11px] text-muted-foreground">{detail}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            <div className="flex flex-col justify-center bg-muted/40 px-5 py-12 md:px-8">
              <div className="overflow-hidden rounded-xl border border-border bg-card">
                <img
                  src={walletImg}
                  alt="Afrixa wallet with escrow balance"
                  className="h-36 w-full border-b border-border object-cover md:h-40"
                  loading="lazy"
                />
                <div className="p-5">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck size={14} weight="fill" className="text-secondary" />
                      In escrow
                    </span>
                    <span className="tnum">Secured</span>
                  </div>
                  <p className="tnum mt-2 text-3xl font-medium">$2,400</p>
                  <div className="mt-3 h-1.5 w-full overflow-hidden bg-muted">
                    <div className="h-full w-2/3 bg-secondary" />
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-xs">
                    <span className="text-muted-foreground">Milestone 2 of 3</span>
                    <span className="font-semibold">Releases on approval</span>
                  </div>
                </div>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Brand identity / Lagos. Funded before kickoff.
              </p>
            </div>
          </div>
        </section>

        {/* Talent and clients */}
        <section id="talent" className="reveal grid border-b border-border md:grid-cols-2">
          <div className="flex flex-col border-b border-border md:border-b-0 md:border-r">
            <img
              src={networkImg}
              alt="African professionals collaborating"
              className="h-44 w-full border-b border-border object-cover md:h-56"
              loading="lazy"
            />
            <div className="flex flex-1 flex-col px-5 py-9 md:px-8">
              <h2 className="text-2xl font-semibold md:text-3xl">For talent</h2>
              <ul className="mt-5 flex-1 divide-y divide-border border-y border-border">
                {TALENT_POINTS.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-2 py-3 text-sm text-muted-foreground md:text-base"
                  >
                    <Check size={15} weight="bold" className="mt-1 shrink-0 text-secondary" />
                    {point}
                  </li>
                ))}
              </ul>
              <Link
                to="/auth"
                search={{ mode: "signup" }}
                className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-md bg-gold px-6 text-sm font-semibold text-gold-foreground transition-colors hover:bg-gold/90"
              >
                Create a profile
                <ArrowRight size={15} weight="bold" />
              </Link>
            </div>
          </div>

          <div className="flex flex-col">
            <img
              src={opportunityImg}
              alt="Client reviewing proposals"
              className="h-44 w-full border-b border-border object-cover md:h-56"
              loading="lazy"
            />
            <div className="flex flex-1 flex-col px-5 py-9 md:px-8">
              <h2 className="text-2xl font-semibold md:text-3xl">For clients</h2>
              <ul className="mt-5 flex-1 divide-y divide-border border-y border-border">
                {CLIENT_POINTS.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-2 py-3 text-sm text-muted-foreground md:text-base"
                  >
                    <Check size={15} weight="bold" className="mt-1 shrink-0 text-secondary" />
                    {point}
                  </li>
                ))}
              </ul>
              <Link
                to="/auth"
                search={{ mode: "signup" }}
                className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-md border border-input px-6 text-sm font-semibold transition-colors hover:bg-muted"
              >
                Post a role
                <ArrowUpRight size={15} weight="bold" />
              </Link>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="reveal border-b border-border px-5 py-12 md:px-8 md:py-16">
          <div className="grid gap-8 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-12">
            <div>
              <h2 className="text-2xl font-semibold leading-tight md:text-3xl">
                Questions, answered.
              </h2>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
                Everything about getting paid, joining and who Afrixa is built for.
              </p>
            </div>

            <div className="divide-y divide-border border-y border-border">
              {FAQ.map((item) => (
                <details key={item.question} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-sm font-semibold [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <span
                      aria-hidden
                      className="grid size-6 shrink-0 place-items-center rounded-md border border-border text-muted-foreground transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="max-w-xl pb-4 pr-8 text-sm leading-relaxed text-muted-foreground">
                    {item.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Closing */}
        <section className="reveal bg-primary px-5 py-12 text-primary-foreground md:px-8 md:py-16">
          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="max-w-lg text-3xl font-semibold tracking-tight md:text-5xl">
                Start with a profile.
              </h2>
              <p className="mt-3 max-w-md text-sm text-primary-foreground/70 md:text-base">
                Free to join. Verification unlocks higher paying work and faster matches.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                to="/auth"
                search={{ mode: "signup" }}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-gold px-6 text-sm font-semibold text-gold-foreground transition-colors hover:bg-gold/90"
              >
                Create an account
                <ArrowRight size={15} weight="bold" />
              </Link>
              <Link
                to="/auth"
                search={{ mode: "signin" }}
                className="inline-flex h-12 items-center justify-center rounded-md border border-primary-foreground/30 px-6 text-sm font-semibold transition-colors hover:bg-primary-foreground/10"
              >
                Log in
              </Link>
            </div>
          </div>
        </section>

        <footer className="border-t border-border bg-primary text-primary-foreground">
          <div className="grid gap-8 px-5 py-10 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] md:px-8">
            <div>
              <img
                src={wordmarkImg}
                alt="Afrixa"
                className="h-7 w-auto object-contain brightness-0 invert"
                width={430}
                height={143}
              />
              <p className="mt-4 max-w-xs text-xs leading-relaxed text-primary-foreground/60">
                Built by Africans, for Africa. Verified work, funded before it starts.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold">Platform</p>
              <ul className="mt-3 space-y-2 text-xs text-primary-foreground/60">
                <li>
                  <a className="hover:text-primary-foreground" href="#work">
                    Open work
                  </a>
                </li>
                <li>
                  <a className="hover:text-primary-foreground" href="#how">
                    How it works
                  </a>
                </li>
                <li>
                  <a className="hover:text-primary-foreground" href="#escrow">
                    Escrow
                  </a>
                </li>
                <li>
                  <a className="hover:text-primary-foreground" href="#faq">
                    FAQ
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold">Account</p>
              <ul className="mt-3 space-y-2 text-xs text-primary-foreground/60">
                <li>
                  <Link className="hover:text-primary-foreground" to="/auth" search={{ mode: "signup" }}>
                    Create an account
                  </Link>
                </li>
                <li>
                  <Link className="hover:text-primary-foreground" to="/auth" search={{ mode: "signin" }}>
                    Log in
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold">Reach us</p>
              <ul className="mt-3 space-y-2 text-xs text-primary-foreground/60">
                <li>hello@afrixa.com</li>
                <li>Lagos, Nigeria</li>
                <li>Mon to Fri, 9am to 6pm WAT</li>
              </ul>
            </div>
          </div>

          <div className="flex flex-col gap-2 border-t border-primary-foreground/15 px-5 py-5 text-xs text-primary-foreground/55 sm:flex-row sm:items-center sm:justify-between md:px-8">
            <span>Afrixa. Built by Africans, for Africa.</span>
            <span>Escrow held until delivery is approved.</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
