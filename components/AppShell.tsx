"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/Icons";
import type { UserDTO } from "@/lib/types";

type NavLink = { href: string; label: string; icon: IconName };

const mainLinks: NavLink[] = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/issues?assignee=me", label: "My issues", icon: "user" },
  { href: "/issues", label: "All issues", icon: "issues" },
  { href: "/issues/board", label: "Board", icon: "board" },
  { href: "/projects", label: "Projects", icon: "project" },
  { href: "/cycles", label: "Cycles", icon: "cycle" },
  { href: "/labels", label: "Labels", icon: "label" },
];

export function AppShell({
  user,
  teams,
  children,
}: {
  user: UserDTO;
  teams: Array<{ id: string; name: string; key: string }>;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let pendingGo = false;
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        target?.closest("input, textarea, select, [contenteditable='true']")
      ) {
        return;
      }
      if (event.key === "c") {
        event.preventDefault();
        router.push("/issues/new");
      } else if (event.key === "/") {
        event.preventDefault();
        router.push("/issues");
      } else if (event.key.toLowerCase() === "g") {
        pendingGo = true;
        window.setTimeout(() => {
          pendingGo = false;
        }, 900);
      } else if (pendingGo && event.key.toLowerCase() === "i") {
        pendingGo = false;
        router.push("/issues");
      } else if (pendingGo && event.key.toLowerCase() === "b") {
        pendingGo = false;
        router.push("/issues/board");
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  async function logout() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch {
      setSigningOut(false);
    }
  }

  function isActive(href: string) {
    const base = href.split("?")[0];
    if (base === "/issues") return pathname === "/issues" || pathname.startsWith("/issues/");
    return pathname === base;
  }

  const nav = (
    <nav className="flex h-full flex-col">
      <div className="flex h-[60px] shrink-0 items-center gap-2.5 border-b border-white/10 px-5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent">
          <Icon name="logo" className="h-4 w-4 text-white" />
        </span>
        <span className="text-[15px] font-semibold tracking-[-0.03em] text-white">Orbit</span>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5">
        <p className="section-title mb-2 px-2 text-rail-muted">Workspace</p>
        <ul className="space-y-0.5">
          {mainLinks.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium transition-colors ${
                  isActive(link.href)
                    ? "bg-white/10 text-white"
                    : "text-rail-muted hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon name={link.icon} className="h-4 w-4" />
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        <p className="section-title mb-2 mt-7 px-2 text-rail-muted">Teams</p>
        {teams.length === 0 ? (
          <Link
            href="/teams"
            onClick={() => setMobileOpen(false)}
            className="block rounded-md px-2.5 py-2 text-[12px] text-rail-muted hover:text-white"
          >
            Create your first team
          </Link>
        ) : (
          <ul className="space-y-0.5">
            {teams.map((team) => (
              <li key={team.id}>
                <Link
                  href={`/teams/${team.id}`}
                  onClick={() => setMobileOpen(false)}
                  className={`flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium transition-colors ${
                    pathname === `/teams/${team.id}`
                      ? "bg-white/10 text-white"
                      : "text-rail-muted hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded bg-white/10 font-key text-[9px] font-bold text-white">
                    {team.key.slice(0, 2)}
                  </span>
                  <span className="truncate">{team.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="shrink-0 border-t border-white/10 p-3">
        <Link
          href="/notifications"
          onClick={() => setMobileOpen(false)}
          className="mb-1 flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium text-rail-muted hover:bg-white/5 hover:text-white"
        >
          <Icon name="bell" className="h-4 w-4" />
          Notifications
        </Link>
        <div className="flex items-center gap-2.5 rounded-md px-2.5 py-2">
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
            style={{ background: user.avatarColor }}
            aria-hidden="true"
          >
            {user.name.slice(0, 1)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12px] font-semibold text-white">{user.name}</span>
            <span className="block truncate text-[10px] text-rail-muted">{user.email}</span>
          </span>
          <button
            type="button"
            onClick={logout}
            disabled={signingOut}
            aria-label="Sign out"
            title="Sign out"
            className="rounded p-1 text-rail-muted hover:bg-white/10 hover:text-white disabled:opacity-50"
          >
            <Icon name="logout" className="h-4 w-4" />
          </button>
        </div>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[236px] bg-rail lg:block">{nav}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-ink/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-[264px] bg-rail">{nav}</aside>
        </div>
      )}

      <div className="lg:pl-[236px]">
        <header className="sticky top-0 z-20 flex h-[60px] items-center gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur sm:px-6">
          <button
            type="button"
            className="btn btn-quiet h-9 w-9 px-0 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Icon name="menu" className="h-5 w-5" />
          </button>
          <Link href="/dashboard" className="flex items-center gap-2 lg:hidden">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent">
              <Icon name="logo" className="h-4 w-4 text-white" />
            </span>
            <span className="font-semibold tracking-[-0.03em]">Orbit</span>
          </Link>
          <div className="hidden flex-1 items-center gap-2 text-[12px] text-muted sm:flex">
            <Icon name="keyboard" className="h-4 w-4" />
            <span>
              Press <kbd className="font-key rounded border border-line bg-canvas px-1.5 py-0.5 text-[10px] text-ink">C</kbd> to create an issue
            </span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/issues/new" className="btn btn-primary">
              <Icon name="plus" className="h-4 w-4" />
              <span className="hidden sm:inline">New issue</span>
            </Link>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1240px] px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
