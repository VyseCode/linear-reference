"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Icon } from "@/components/Icons";
import { EmptyState, PriorityMark, ProgressBar, StatusBadge, formatDate } from "@/components/ui";
import { jsonBody, patchBody, request } from "@/lib/client";
import type { CycleDTO, IssueDTO, TeamDTO } from "@/lib/types";

export function CyclesView({
  cycles,
  teams,
  activeTeamId,
  viewerId,
}: {
  cycles: CycleDTO[];
  teams: TeamDTO[];
  activeTeamId: string | null;
  viewerId: string;
}) {
  const router = useRouter();
  const [teamId] = useState(activeTeamId ?? teams[0]?.id ?? "");
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const team = teams.find((item) => item.id === teamId);
  const isAdmin = Boolean(
    team?.members.some((member) => member.id === viewerId && member.role === "admin"),
  );

  async function create(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await request("/api/cycles", jsonBody({
        teamId,
        name,
        startDate: new Date(`${startDate}T00:00:00Z`).toISOString(),
        endDate: new Date(`${endDate}T00:00:00Z`).toISOString(),
      }));
      setName(""); setStartDate(""); setEndDate("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create cycle");
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(cycle: CycleDTO, status: string) {
    setError("");
    try {
      await request(`/api/cycles/${cycle.id}`, patchBody({ status }));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update cycle");
    }
  }

  async function remove(cycle: CycleDTO) {
    if (!window.confirm(`Delete cycle "${cycle.name}"? Issues will lose the cycle link.`)) return;
    setError("");
    try {
      await request(`/api/cycles/${cycle.id}`, { method: "DELETE" });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete cycle");
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div>
        <div className="card mb-4 flex flex-wrap items-center gap-2 px-3 py-3">
          <label htmlFor="cycle-team" className="section-title">Team</label>
          <select id="cycle-team" className="input w-auto min-w-[150px]" value={teamId} onChange={(e) => router.push(`/cycles?teamId=${e.target.value}`)}>
            {teams.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          {cycles.length > 0 && (
            <span className="tabular ml-auto text-[11px] text-muted">{cycles.length} cycles</span>
          )}
        </div>
        {error && <p role="alert" className="mb-3 rounded-md bg-accent-soft px-3 py-2 text-[12px] text-[#9c3b1a]">{error}</p>}
        {cycles.length === 0 ? (
          <EmptyState icon="cycle" title="No cycles yet" description="Cycles give a team a fixed window for a focused batch of work." />
        ) : (
          <ul className="space-y-3">
            {cycles.map((cycle) => (
              <li key={cycle.id} className="card px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/cycles/${cycle.id}`} className="text-[14px] font-semibold hover:text-accent">{cycle.name}</Link>
                      <span className={`pill ${cycle.status === "active" ? "border-accent text-accent" : ""}`}>{cycle.status}</span>
                    </div>
                    <p className="tabular mt-1 text-[11px] text-muted">
                      {formatDate(cycle.startDate)} — {formatDate(cycle.endDate)}
                    </p>
                  </div>
                  {isAdmin && (
                    <div className="flex flex-wrap gap-1.5">
                      {cycle.status !== "active" && (
                        <button type="button" className="btn btn-secondary h-8" onClick={() => changeStatus(cycle, "active")}>
                          <Icon name="bolt" className="h-3.5 w-3.5" /> Set active
                        </button>
                      )}
                      {cycle.status === "active" && (
                        <button type="button" className="btn btn-secondary h-8" onClick={() => changeStatus(cycle, "completed")}>
                          <Icon name="check" className="h-3.5 w-3.5" /> Complete
                        </button>
                      )}
                      {cycle.status !== "active" && (
                        <button type="button" className="btn btn-quiet h-8 w-8 px-0 text-muted hover:text-accent" onClick={() => remove(cycle)} aria-label={`Delete ${cycle.name}`}>
                          <Icon name="trash" className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <div className="mt-4">
                  <ProgressBar value={cycle.progress} />
                  <p className="tabular mt-1.5 text-[11px] text-muted">
                    {cycle.doneCount} of {cycle.issueCount} issues done · {cycle.progress}%
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <aside className="card h-fit px-5 py-5">
        <h2 className="text-[14px] font-semibold">New cycle</h2>
        {!isAdmin ? (
          <p className="mt-2 text-[12px] text-muted">Only team admins can manage cycles.</p>
        ) : (
          <form onSubmit={create} className="mt-4 space-y-3">
            <div>
              <label className="label-text" htmlFor="cycle-name">Name</label>
              <input id="cycle-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Cycle 23" required minLength={2} />
            </div>
            <div>
              <label className="label-text" htmlFor="cycle-start">Start date</label>
              <input id="cycle-start" className="input" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
            </div>
            <div>
              <label className="label-text" htmlFor="cycle-end">End date</label>
              <input id="cycle-end" className="input" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
            </div>
            {error && <p role="alert" className="rounded-md bg-accent-soft px-3 py-2 text-[12px] text-[#9c3b1a]">{error}</p>}
            <button type="submit" disabled={busy} className="btn btn-primary w-full">
              <Icon name="plus" className="h-4 w-4" /> {busy ? "Creating…" : "Create cycle"}
            </button>
          </form>
        )}
      </aside>
    </div>
  );
}

export function CycleDetailView({
  cycle,
  issues,
  isAdmin,
}: {
  cycle: CycleDTO;
  issues: IssueDTO[];
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function changeStatus(status: string) {
    setBusy(true);
    setError("");
    try {
      await request(`/api/cycles/${cycle.id}`, patchBody({ status }));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update cycle");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="card mb-5 px-5 py-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[18px] font-semibold tracking-[-0.02em]">{cycle.name}</h2>
              <span className={`pill ${cycle.status === "active" ? "border-accent text-accent" : ""}`}>{cycle.status}</span>
            </div>
            <p className="tabular mt-1 text-[12px] text-muted">
              {formatDate(cycle.startDate)} — {formatDate(cycle.endDate)}
            </p>
          </div>
          {isAdmin && (
            <div className="flex gap-2">
              {cycle.status !== "active" && (
                <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => changeStatus("active")}>
                  <Icon name="bolt" className="h-4 w-4" /> Set active
                </button>
              )}
              {cycle.status === "active" && (
                <button type="button" className="btn btn-primary" disabled={busy} onClick={() => changeStatus("completed")}>
                  <Icon name="check" className="h-4 w-4" /> Complete cycle
                </button>
              )}
            </div>
          )}
        </div>
        <div className="mt-5">
          <div className="mb-2 flex justify-between text-[12px]">
            <span className="font-medium">Progress</span>
            <span className="tabular text-muted">{cycle.doneCount}/{cycle.issueCount} done · {cycle.progress}%</span>
          </div>
          <ProgressBar value={cycle.progress} />
        </div>
        {error && <p role="alert" className="mt-3 rounded-md bg-accent-soft px-3 py-2 text-[12px] text-[#9c3b1a]">{error}</p>}
      </div>

      <section className="card overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <h2 className="text-[14px] font-semibold">Issues in this cycle</h2>
        </div>
        {issues.length === 0 ? (
          <div className="px-5 py-12 text-center text-[12px] text-muted">
            Nothing committed to this cycle yet.
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {issues.map((issue) => (
              <li key={issue.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <Link href={`/issues/${issue.id}`} className="font-key w-[74px] text-[11px] text-muted hover:text-accent">{issue.key}</Link>
                <Link href={`/issues/${issue.id}`} className="min-w-[180px] flex-1 truncate text-[13px] font-medium hover:text-accent">{issue.title}</Link>
                <PriorityMark priority={issue.priority} />
                <StatusBadge status={issue.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
