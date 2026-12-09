"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Briefcase, LogOut, Send, Sun, UserRound, type LucideIcon } from "lucide-react";
import { Suspense, type ReactNode } from "react";
import { supabase, supabaseConfigured } from "@/lib/supabase/client";
import { cx, IconButton, Spinner } from "./ui";

const NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/", label: "Heute", icon: Sun },
  { href: "/jobs", label: "Jobs", icon: Briefcase },
  { href: "/bewerbungen", label: "Bewerbungen", icon: Send },
  { href: "/profil", label: "Profil", icon: UserRound },
];

/** Wortmarke: curric + oolah im Akzent */
export function Logo({ small }: { small?: boolean }) {
  return (
    <span className={cx("flex items-center gap-2 font-semibold tracking-tight", small ? "text-body" : "text-[15px]")}>
      <span
        className={cx("flex shrink-0 items-center justify-center rounded-[7px] bg-accent font-bold text-on-accent", small ? "h-6 w-6 text-[13px]" : "h-[30px] w-[30px] text-[16px]")}
        aria-hidden
      >
        c.
      </span>
      <span>
        curric<span className="text-accent">oolah</span>
      </span>
    </span>
  );
}

function isActive(path: string | null, href: string) {
  if (path === null) return false;
  return href === "/" ? path === "/" : path.startsWith(href);
}

function NavLinks({ variant, path }: { variant: "side" | "bottom"; path: string | null }) {
  return NAV.map((n) => {
    const on = isActive(path, n.href);
    const Icon = n.icon;
    if (variant === "side")
      return (
        <Link
          key={n.href}
          href={n.href}
          aria-current={on ? "page" : undefined}
          className={cx(
            "relative flex h-9 items-center gap-2.5 rounded-control px-2.5 text-body transition",
            on ? "bg-surface font-medium text-text shadow-sm" : "text-muted hover:bg-surface-2 hover:text-text",
          )}
        >
          {on && <span className="absolute -left-3 top-2 h-5 w-[3px] rounded-r bg-accent" aria-hidden />}
          <Icon size={17} strokeWidth={on ? 2.25 : 1.75} className={on ? "text-accent" : undefined} aria-hidden />
          {n.label}
        </Link>
      );
    return (
      <Link
        key={n.href}
        href={n.href}
        aria-current={on ? "page" : undefined}
        className={cx("flex flex-1 flex-col items-center gap-1 pb-1.5 pt-2 text-[11px] font-medium", on ? "text-accent" : "text-muted")}
      >
        <span className={cx("flex h-7 w-12 items-center justify-center rounded-full transition", on && "bg-accent-soft")}>
          <Icon size={20} strokeWidth={on ? 2.25 : 1.75} aria-hidden />
        </span>
        {n.label}
      </Link>
    );
  });
}

function ActiveNav({ variant }: { variant: "side" | "bottom" }) {
  return <NavLinks variant={variant} path={usePathname()} />;
}

// Die URL ist erst zur Laufzeit bekannt: Links sofort zeigen, Markierung streamt hinterher.
function Nav({ variant }: { variant: "side" | "bottom" }) {
  return (
    <Suspense fallback={<NavLinks variant={variant} path={null} />}>
      <ActiveNav variant={variant} />
    </Suspense>
  );
}

function Logout() {
  const router = useRouter();
  return (
    <IconButton
      icon={LogOut}
      label="Abmelden"
      size="sm"
      onClick={async () => {
        await supabase().auth.signOut();
        router.replace("/login");
        router.refresh();
      }}
    />
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  if (!supabaseConfigured) return <SetupNotice />;

  return (
    <div className="min-h-screen md:flex">
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r border-border bg-surface-2/40 px-3 py-5 md:flex">
        <Link href="/" className="mb-7 px-1.5">
          <Logo />
        </Link>
        <nav className="flex flex-col gap-0.5">
          <Nav variant="side" />
        </nav>
        <div className="mt-auto px-1">
          <Logout />
        </div>
      </aside>

      <div className="flex items-center justify-between px-4 pt-[max(0.5rem,env(safe-area-inset-top))] md:hidden">
        <Link href="/">
          <Logo small />
        </Link>
        <Logout />
      </div>

      <main className="w-full min-w-0 px-4 pb-28 pt-4 md:px-8 md:pb-12 md:pt-8 2xl:px-12">
        <Suspense fallback={<Spinner />}>{children}</Suspense>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <Nav variant="bottom" />
      </nav>
    </div>
  );
}

function SetupNotice() {
  return (
    <main className="mx-auto max-w-lg px-4 py-16">
      <Logo />
      <h1 className="mt-8 text-display font-semibold">Fast startklar</h1>
      <p className="mt-3 text-body text-muted">
        Die App weiß noch nicht, wo ihre Datenbank liegt. Lege <code>.env.local</code> nach dem Muster von <code>.env.example</code> an und starte den Dev-Server neu.
      </p>
    </main>
  );
}
