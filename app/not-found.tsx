import Link from "next/link";
import { Icon } from "@/components/Icons";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 text-center">
      <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-accent-soft text-accent">
        <Icon name="search" className="h-6 w-6" />
      </span>
      <p className="font-key text-[12px] uppercase tracking-[0.2em] text-muted">404</p>
      <h1 className="mt-2 text-[26px] font-semibold tracking-[-0.03em] text-ink">
        That page is off orbit
      </h1>
      <p className="mt-2 max-w-sm text-[13px] text-muted">
        The link may be stale, or the item may have been deleted. Head back to your workspace.
      </p>
      <Link href="/dashboard" className="btn btn-primary mt-6">
        Back to dashboard
      </Link>
    </div>
  );
}
