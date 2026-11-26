import type { ReactNode } from "react";
import { Icon } from "@/components/Icons";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="grid min-h-screen lg:grid-cols-[minmax(360px,44%)_1fr]">
      <section className="relative hidden overflow-hidden bg-rail px-12 py-14 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-[460px] w-[460px] rounded-full border border-white/10" />
        <div className="pointer-events-none absolute right-16 top-40 h-[300px] w-[300px] rounded-full border border-white/5" />

        <div className="relative flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent">
            <Icon name="logo" className="h-5 w-5 text-white" />
          </span>
          <span className="text-lg font-semibold tracking-[-0.03em]">Orbit</span>
        </div>

        <div className="relative max-w-md">
          <p className="mb-4 font-key text-[11px] uppercase tracking-[0.2em] text-rail-muted">
            Mission control for product teams
          </p>
          <h2 className="text-[38px] font-semibold leading-[1.1] tracking-[-0.04em]">
            Less status noise.
            <br />
            More shipped work.
          </h2>
          <p className="mt-5 max-w-sm text-[14px] leading-relaxed text-rail-muted">
            Issues, cycles and projects in one calm workspace. Know what is moving,
            what is blocked, and who owns the next step.
          </p>
          <div className="mt-10 flex flex-wrap gap-2 text-[11px] font-medium text-rail-muted">
            <span className="rounded-full border border-white/15 px-3 py-1.5">Cycles</span>
            <span className="rounded-full border border-white/15 px-3 py-1.5">Board</span>
            <span className="rounded-full border border-white/15 px-3 py-1.5">Velocity</span>
            <span className="rounded-full border border-white/15 px-3 py-1.5">Activity</span>
          </div>
        </div>

        <p className="relative text-[11px] text-rail-muted">
          Reference implementation · local demo environment
        </p>
      </section>

      <section className="flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full">
          <div className="mb-10 flex items-center gap-2 lg:hidden">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent">
              <Icon name="logo" className="h-4 w-4 text-white" />
            </span>
            <span className="text-base font-semibold tracking-[-0.03em]">Orbit</span>
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}
