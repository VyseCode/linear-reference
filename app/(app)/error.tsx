"use client";

import { useEffect } from "react";
import { Icon } from "@/components/Icons";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[page] render failed:", error);
  }, [error]);

  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
        <Icon name="bolt" className="h-5 w-5" />
      </span>
      <h2 className="text-[15px] font-semibold text-ink">This view could not load</h2>
      <p className="mt-1.5 max-w-sm text-[13px] text-muted">
        Something went wrong while reading this data. Try again — your work is safe.
      </p>
      <button type="button" onClick={reset} className="btn btn-primary mt-5">
        Try again
      </button>
    </div>
  );
}
