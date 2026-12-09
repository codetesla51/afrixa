import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  CaretLeft,
  ChatCircleDots,
  Compass,
  House,
  NotePencil,
  UserCircle,
  UsersThree,
  Wallet,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";

import wordmarkImg from "@/assets/afrixa-wordmark.png";
import { useAuth } from "@/hooks/useAuth";
import { initials } from "@/lib/afrixa";
import { cn } from "@/lib/utils";

type NavItem = {
  to: "/home" | "/explore" | "/gigs" | "/feed" | "/messages" | "/wallet" | "/profile";
  label: string;
  Icon: typeof House;
};

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Work",
    items: [
      { to: "/home", label: "Home", Icon: House },
      { to: "/explore", label: "Explore", Icon: Compass },
      { to: "/gigs", label: "Gigs and jobs", Icon: NotePencil },
    ],
  },
  {
    label: "People",
    items: [
      { to: "/feed", label: "Network", Icon: UsersThree },
      { to: "/messages", label: "Chats", Icon: ChatCircleDots },
    ],
  },
  {
    label: "Account",
    items: [
      { to: "/wallet", label: "Wallet", Icon: Wallet },
      { to: "/profile", label: "Profile", Icon: UserCircle },
    ],
  },
];

function useVisibleGroups() {
  const { profile } = useAuth();
  const isClient = profile?.role === "client";
  return NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(({ to }) => !(isClient && to === "/explore")),
  })).filter((group) => group.items.length > 0);
}

const MOBILE_NAV = [
  { to: "/home", label: "Home", Icon: House },
  { to: "/explore", label: "Explore", Icon: Compass },
  { to: "/feed", label: "Network", Icon: UsersThree },
  { to: "/messages", label: "Chats", Icon: ChatCircleDots },
  { to: "/profile", label: "You", Icon: UserCircle },
] as const;

function openComposer() {
  window.dispatchEvent(new CustomEvent("afrixa:open-composer"));
}

export function BottomNav() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-5">
        {MOBILE_NAV.map(({ to, label, Icon }) => {
          const active = pathname === to || (to !== "/home" && pathname.startsWith(to));
          return (
            <li key={to}>
              <Link
                to={to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium",
                  active ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {active ? (
                  <span aria-hidden className="absolute inset-x-4 top-0 h-0.5 bg-gold" />
                ) : null}
                <Icon size={21} weight={active ? "fill" : "regular"} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function Sidebar() {
  const { profile } = useAuth();
  const groups = useVisibleGroups();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[244px] flex-col border-r border-border bg-card md:flex">
      <Link
        to="/home"
        aria-label="Afrixa home"
        className="flex h-16 shrink-0 items-center border-b border-border px-5"
      >
        <img src={wordmarkImg} alt="Afrixa" className="h-7 w-auto object-contain" />
      </Link>

      <nav aria-label="Main" className="flex-1 overflow-y-auto py-5">
        {groups.map((group) => (
          <div key={group.label} className="mb-6 px-3">
            <p className="px-2 pb-2 text-[11px] font-medium text-muted-foreground">{group.label}</p>
            <ul>
              {group.items.map(({ to, label, Icon }) => (
                <li key={to}>
                  <Link
                    to={to}
                    title={label}
                    aria-label={label}
                    activeProps={{ "data-active": "true" } as never}
                    className={cn(
                      "relative flex h-10 items-center gap-3 rounded-md px-2 text-sm font-medium text-foreground/70 transition-colors",
                      "hover:bg-muted hover:text-foreground",
                      "data-[active=true]:bg-muted data-[active=true]:text-foreground",
                      "data-[active=true]:before:absolute data-[active=true]:before:inset-y-2 data-[active=true]:before:left-0 data-[active=true]:before:w-0.5 data-[active=true]:before:bg-gold",
                    )}
                  >
                    <Icon size={18} weight="regular" className="shrink-0" />
                    <span className="truncate">{label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-border p-3">
        <button
          type="button"
          onClick={openComposer}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <NotePencil size={17} weight="bold" />
          Create post
        </button>

        <Link
          to="/profile"
          title={profile?.full_name || "Your profile"}
          className="mt-3 flex items-center gap-3 rounded-md p-1.5 hover:bg-muted"
        >
          <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-muted text-xs font-bold">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="" className="size-full object-cover" />
            ) : (
              initials(profile?.full_name)
            )}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">
              {profile?.full_name || "Your profile"}
            </span>
            <span className="block text-xs capitalize text-muted-foreground">
              {profile?.role || "Member"}
            </span>
          </span>
        </Link>
      </div>
    </aside>
  );
}

export function ScreenHeader({
  title,
  subtitle,
  back,
  action,
  tone = "light",
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  action?: ReactNode;
  tone?: "light" | "dark";
}) {
  const router = useRouter();
  const { profile } = useAuth();
  const dark = tone === "dark";

  return (
    <header
      className={cn(
        "sticky top-0 z-20 flex items-center gap-3 border-b px-4 py-3 md:px-8 md:py-4",
        dark ? "border-transparent bg-primary text-primary-foreground" : "bg-background",
      )}
    >
      {back ? (
        <button
          type="button"
          aria-label="Go back"
          onClick={() => router.history.back()}
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-md border",
            dark ? "border-primary-foreground/25" : "border-border bg-card",
          )}
        >
          <CaretLeft size={18} />
        </button>
      ) : null}

      <div className="min-w-0 flex-1">
        {title ? (
          <h1 className="truncate text-lg font-semibold tracking-tight md:text-xl">{title}</h1>
        ) : null}
        {subtitle ? (
          <p
            className={cn(
              "truncate text-xs md:text-sm",
              dark ? "text-primary-foreground/70" : "text-muted-foreground",
            )}
          >
            {subtitle}
          </p>
        ) : null}
        {!title && !subtitle ? <span className="block h-9" aria-hidden /> : null}
      </div>

      {action}

      <Link
        to="/notifications"
        aria-label="Notifications"
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-md border",
          dark ? "border-primary-foreground/25" : "border-border bg-card",
        )}
      >
        <Bell size={17} />
      </Link>

      <Link
        to="/profile"
        aria-label="Open profile"
        className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-muted text-[11px] font-bold"
      >
        {profile?.avatar_url ? (
          <img src={profile.avatar_url} alt="" className="size-full object-cover" />
        ) : (
          initials(profile?.full_name)
        )}
      </Link>
    </header>
  );
}

export function AppShell({
  children,
  nav = true,
  className,
}: {
  children: ReactNode;
  nav?: boolean;
  className?: string;
}) {
  return (
    <div className="min-h-dvh w-full bg-background">
      {nav ? <Sidebar /> : null}
      <div className={cn("min-h-dvh", nav && "md:pl-[244px]")}>
        <div className={cn(nav && "pb-20 md:pb-0", className)}>
          <div className="mx-auto min-h-dvh w-full max-w-[1160px] bg-card md:border-x md:border-border">
            {children}
          </div>
        </div>
      </div>
      {nav ? <BottomNav /> : null}
    </div>
  );
}
