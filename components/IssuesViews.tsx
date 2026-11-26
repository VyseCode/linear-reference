"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Icon } from "@/components/Icons";
import {
  Avatar,
  EmptyState,
  LabelPill,
  PriorityMark,
  StatusBadge,
  activityText,
  formatDate,
} from "@/components/ui";
import { jsonBody, patchBody, request } from "@/lib/client";
import {
  BOARD_STATUSES,
  ISSUE_STATUSES,
  PRIORITIES,
  PRIORITY_LABELS,
  STATUS_LABELS,
  type IssueStatus,
  type Priority,
} from "@/lib/constants";
import type {
  ActivityDTO,
  CommentDTO,
  CycleDTO,
  IssueDTO,
  LabelDTO,
  Paginated,
  ProjectDTO,
  TeamDTO,
} from "@/lib/types";

type Filters = {
  q?: string;
  status?: string;
  priority?: string;
  assignee?: string;
  teamId?: string;
  cycle?: string;
  sort?: string;
  order?: string;
};

function filterUrl(filters: Filters, base: string, extra?: Record<string, string>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value && value !== "all") params.set(key, value);
  }
  for (const [key, value] of Object.entries(extra ?? {})) {
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? `${base}?${query}` : base;
}

function FilterBar({
  teams,
  filters,
  base,
  onSearch,
}: {
  teams: TeamDTO[];
  filters: Filters;
  base: string;
  onSearch: (value: string) => void;
}) {
  const router = useRouter();
  const [search, setSearch] = useState(filters.q ?? "");
  function apply(changes: Partial<Filters>) {
    router.push(filterUrl({ ...filters, ...changes }, base));
  }
  return (
    <div className="card mb-4 flex flex-wrap items-center gap-2 px-3 py-3">
      <form
        className="relative min-w-[180px] flex-1"
        onSubmit={(event) => {
          event.preventDefault();
          onSearch(search);
        }}
      >
        <Icon name="search" className="absolute left-2.5 top-2.5 h-4 w-4 text-muted" />
        <input
          aria-label="Search issues"
          className="input pl-8"
          placeholder="Search by title or key…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </form>
      <select aria-label="Team" className="input w-auto min-w-[120px]" value={filters.teamId ?? "all"} onChange={(e) => apply({ teamId: e.target.value })}>
        <option value="all">All teams</option>
        {teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
      </select>
      <select aria-label="Status" className="input w-auto min-w-[110px]" value={filters.status ?? "all"} onChange={(e) => apply({ status: e.target.value })}>
        <option value="all">All statuses</option>
        {ISSUE_STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}
      </select>
      <select aria-label="Priority" className="input w-auto min-w-[110px]" value={filters.priority ?? "all"} onChange={(e) => apply({ priority: e.target.value })}>
        <option value="all">All priorities</option>
        {PRIORITIES.map((priority) => <option key={priority} value={priority}>{PRIORITY_LABELS[priority]}</option>)}
      </select>
      <select aria-label="Assignee" className="input w-auto min-w-[110px]" value={filters.assignee ?? "all"} onChange={(e) => apply({ assignee: e.target.value })}>
        <option value="all">Anyone</option>
        <option value="me">Assigned to me</option>
        <option value="unassigned">Unassigned</option>
      </select>
      {Object.values(filters).some((value) => value && value !== "all") && (
        <Link href={base} className="btn btn-quiet px-2 text-[12px]">Clear</Link>
      )}
    </div>
  );
}

export function IssuesView({
  result,
  teams,
  filters,
  viewerId,
}: {
  result: Paginated<IssueDTO>;
  teams: TeamDTO[];
  filters: Filters;
  viewerId: string;
}) {
  const router = useRouter();
  const [error, setError] = useState("");

  async function assignToMe(issue: IssueDTO) {
    setError("");
    try {
      await request(`/api/issues/${issue.id}`, patchBody({ assignee: viewerId }));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not assign issue");
    }
  }

  return (
    <>
      <FilterBar teams={teams} filters={filters} base="/issues" onSearch={(q) => router.push(filterUrl({ ...filters, q }, "/issues"))} />
      {error && <p role="alert" className="mb-3 rounded-md bg-accent-soft px-3 py-2 text-[12px] text-[#9c3b1a]">{error}</p>}
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <h2 className="text-[13px] font-semibold">Issues</h2>
          <span className="tabular text-[11px] text-muted">
            {result.total} {result.total === 1 ? "issue" : "issues"}
          </span>
        </div>
        {result.items.length === 0 ? (
          <div className="px-5 py-16">
            <EmptyState
              icon="search"
              title="No issues match these filters"
              description="Try widening your filters or search terms. New issues start in the backlog."
              action={<Link href="/issues/new" className="btn btn-primary">Create an issue</Link>}
            />
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {result.items.map((issue) => (
              <li key={issue.id} className="flex flex-wrap items-center gap-3 px-5 py-3 hover:bg-canvas/60">
                <Link href={`/issues/${issue.id}`} className="font-key w-[74px] shrink-0 text-[11px] text-muted hover:text-accent">{issue.key}</Link>
                <Link href={`/issues/${issue.id}`} className="min-w-[180px] flex-1 truncate text-[13px] font-medium hover:text-accent">{issue.title}</Link>
                <span className="hidden w-[150px] flex-wrap gap-1 xl:flex">
                  {issue.labels.slice(0, 2).map((label) => <LabelPill key={label.id} label={label} />)}
                </span>
                <span className="hidden w-[110px] md:block"><PriorityMark priority={issue.priority} /></span>
                <span className="w-[120px]"><StatusBadge status={issue.status} /></span>
                <span className="hidden text-[11px] text-muted lg:block">{formatDate(issue.dueDate)}</span>
                <Avatar user={issue.assignee} size={22} />
                <button
                  type="button"
                  onClick={() => assignToMe(issue)}
                  disabled={issue.assignee?.id === viewerId}
                  title="Assign to me"
                  aria-label={`Assign ${issue.key} to me`}
                  className="btn btn-quiet h-7 w-7 px-0 disabled:opacity-30"
                >
                  <Icon name="user" className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex items-center justify-between border-t border-line px-5 py-3 text-[12px] text-muted">
          <span className="tabular">Page {result.page} of {Math.max(1, result.pages)}</span>
          <div className="flex gap-2">
            <button
              type="button"
              className="btn btn-secondary h-8"
              disabled={result.page <= 1}
              onClick={() => router.push(filterUrl(filters, "/issues", { page: String(result.page - 1) }))}
            >
              <Icon name="arrowLeft" className="h-3.5 w-3.5" /> Previous
            </button>
            <button
              type="button"
              className="btn btn-secondary h-8"
              disabled={result.page >= result.pages}
              onClick={() => router.push(filterUrl(filters, "/issues", { page: String(result.page + 1) }))}
            >
              Next <Icon name="chevronRight" className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>
    </>
  );
}

export function BoardView({
  board,
  teams,
  filters,
  teamId,
}: {
  board: Record<IssueStatus, IssueDTO[]>;
  teams: TeamDTO[];
  filters: Filters;
  teamId: string | null;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState<IssueStatus | null>(null);

  async function move(issueId: string, status: IssueStatus) {
    setError("");
    try {
      await request(`/api/issues/${issueId}`, patchBody({ status }));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not move issue");
    }
  }

  return (
    <>
      <FilterBar teams={teams} filters={{ ...filters, teamId: teamId ?? undefined }} base="/issues/board" onSearch={(q) => router.push(filterUrl({ ...filters, teamId: teamId ?? undefined, q }, "/issues/board"))} />
      {error && <p role="alert" className="mb-3 rounded-md bg-accent-soft px-3 py-2 text-[12px] text-[#9c3b1a]">{error}</p>}
      {!teamId ? (
        <EmptyState icon="board" title="Create a team to see a board" description="A board groups your team's issues by status so you can see flow at a glance." action={<Link href="/teams" className="btn btn-primary">Create a team</Link>} />
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-4">
          {BOARD_STATUSES.map((status) => {
            const items = board[status] ?? [];
            return (
              <section
                key={status}
                onDragOver={(event) => { event.preventDefault(); setDragOver(status); }}
                onDragLeave={() => setDragOver(null)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragOver(null);
                  const id = event.dataTransfer.getData("text/plain");
                  if (id) move(id, status);
                }}
                className={`flex w-[272px] shrink-0 flex-col rounded-lg border bg-canvas/60 p-2.5 transition-colors ${dragOver === status ? "border-accent bg-accent-soft/40" : "border-line"}`}
              >
                <div className="mb-2 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] font-semibold">{STATUS_LABELS[status]}</span>
                    <span className="tabular rounded-full bg-surface px-1.5 text-[10px] text-muted">{items.length}</span>
                  </div>
                  <Link href={`/issues/new?status=${status}`} aria-label={`Add issue to ${STATUS_LABELS[status]}`} className="rounded p-1 text-muted hover:bg-surface hover:text-accent">
                    <Icon name="plus" className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <div className="min-h-[100px] flex-1 space-y-2">
                  {items.length === 0 ? (
                    <p className="rounded-md border border-dashed border-line px-2 py-6 text-center text-[11px] text-muted">
                      No issues here. Drag one in.
                    </p>
                  ) : (
                    items.map((issue) => (
                      <article
                        key={issue.id}
                        draggable
                        onDragStart={(event) => event.dataTransfer.setData("text/plain", issue.id)}
                        className="card cursor-grab px-3 py-2.5 active:cursor-grabbing"
                      >
                        <div className="mb-1.5 flex items-center justify-between">
                          <span className="font-key text-[10px] text-muted">{issue.key}</span>
                          <Avatar user={issue.assignee} size={18} />
                        </div>
                        <Link href={`/issues/${issue.id}`} className="block text-[12px] font-medium leading-snug hover:text-accent">
                          {issue.title}
                        </Link>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {issue.labels.slice(0, 2).map((label) => <LabelPill key={label.id} label={label} />)}
                          <PriorityMark priority={issue.priority} />
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}

export type TeamFormData = {
  id: string;
  name: string;
  key: string;
  members: Array<{ id: string; name: string }>;
  labels: LabelDTO[];
  cycles: CycleDTO[];
  projects: ProjectDTO[];
};

export function IssueForm({ teams, initialStatus }: { teams: TeamFormData[]; initialStatus?: IssueStatus }) {
  const router = useRouter();
  const [teamId, setTeamId] = useState(teams[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<IssueStatus>(initialStatus ?? "backlog");
  const [priority, setPriority] = useState<Priority>("none");
  const [assignee, setAssignee] = useState("");
  const [labelIds, setLabelIds] = useState<string[]>([]);
  const [estimate, setEstimate] = useState("0");
  const [dueDate, setDueDate] = useState("");
  const [cycle, setCycle] = useState("");
  const [project, setProject] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const team = teams.find((item) => item.id === teamId);

  function selectTeam(id: string) {
    setTeamId(id);
    setLabelIds([]);
    setAssignee("");
    setCycle("");
    setProject("");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await request<{ issue: { id: string } }>(
        "/api/issues",
        jsonBody({
          teamId, title, description, status, priority,
          assignee: assignee || null,
          labels: labelIds,
          estimate: Number(estimate) || 0,
          dueDate: dueDate ? new Date(`${dueDate}T12:00:00Z`).toISOString() : null,
          cycle: cycle || null,
          project: project || null,
        }),
      );
      router.push(`/issues/${data.issue.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create issue");
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <form onSubmit={submit} className="card px-5 py-5">
        {teams.length === 0 ? (
          <EmptyState icon="teams" title="Create a team first" description="Issues belong to a team, which supplies the key and member list." action={<Link href="/teams" className="btn btn-primary">Create a team</Link>} />
        ) : (
          <>
            <div className="mb-4">
              <label className="label-text" htmlFor="issue-title">Title</label>
              <input id="issue-title" className="input h-11 text-[15px]" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="A clear, short description of the work" required maxLength={200} />
            </div>
            <div className="mb-4">
              <label className="label-text" htmlFor="issue-description">Description</label>
              <textarea id="issue-description" className="input textarea min-h-[160px]" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Add context, acceptance criteria and links…" />
            </div>
            {error && <p role="alert" className="mb-4 rounded-md bg-accent-soft px-3 py-2 text-[12px] text-[#9c3b1a]">{error}</p>}
            <button type="submit" disabled={busy} className="btn btn-primary">
              <Icon name="plus" className="h-4 w-4" /> {busy ? "Creating…" : "Create issue"}
            </button>
          </>
        )}
      </form>

      {teams.length > 0 && (
        <aside className="card h-fit px-5 py-5">
          <h2 className="mb-4 text-[14px] font-semibold">Properties</h2>
          <div className="space-y-3">
            <div>
              <label className="label-text" htmlFor="issue-team">Team</label>
              <select id="issue-team" className="input" value={teamId} onChange={(e) => selectTeam(e.target.value)}>
                {teams.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text" htmlFor="issue-status">Status</label>
              <select id="issue-status" className="input" value={status} onChange={(e) => setStatus(e.target.value as IssueStatus)}>
                {ISSUE_STATUSES.map((item) => <option key={item} value={item}>{STATUS_LABELS[item]}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text" htmlFor="issue-priority">Priority</label>
              <select id="issue-priority" className="input" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
                {PRIORITIES.map((item) => <option key={item} value={item}>{PRIORITY_LABELS[item]}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text" htmlFor="issue-assignee">Assignee</label>
              <select id="issue-assignee" className="input" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
                <option value="">Unassigned</option>
                {team?.members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text" htmlFor="issue-cycle">Cycle</label>
              <select id="issue-cycle" className="input" value={cycle} onChange={(e) => setCycle(e.target.value)}>
                <option value="">No cycle</option>
                {team?.cycles.filter((item) => item.status !== "completed").map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text" htmlFor="issue-project">Project</label>
              <select id="issue-project" className="input" value={project} onChange={(e) => setProject(e.target.value)}>
                <option value="">No project</option>
                {team?.projects.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text" htmlFor="issue-estimate">Estimate</label>
              <input id="issue-estimate" className="input" type="number" min={0} max={1000} value={estimate} onChange={(e) => setEstimate(e.target.value)} />
            </div>
            <div>
              <label className="label-text" htmlFor="issue-due">Due date</label>
              <input id="issue-due" className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
            <div>
              <span className="label-text">Labels</span>
              <div className="flex flex-wrap gap-1.5">
                {team?.labels.length === 0 && <span className="text-[11px] text-muted">No labels in this team yet.</span>}
                {team?.labels.map((label) => (
                  <button
                    key={label.id}
                    type="button"
                    onClick={() => setLabelIds((ids) => ids.includes(label.id) ? ids.filter((id) => id !== label.id) : [...ids, label.id])}
                    aria-pressed={labelIds.includes(label.id)}
                    className={`rounded-full border px-2 py-1 text-[11px] font-semibold ${labelIds.includes(label.id) ? "border-accent bg-accent-soft text-accent" : "border-line text-muted"}`}
                  >
                    {label.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}

export function IssueDetailView({
  issue,
  comments,
  activity,
  members,
  labels,
  cycles,
  projects,
  teams,
  viewerId,
}: {
  issue: IssueDTO;
  comments: CommentDTO[];
  activity: ActivityDTO[];
  members: Array<{ id: string; name: string; avatarColor: string }>;
  labels: LabelDTO[];
  cycles: CycleDTO[];
  projects: ProjectDTO[];
  teams: Array<{ id: string; name: string }>;
  viewerId: string;
}) {
  const router = useRouter();
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState("");
  const [locked, setLocked] = useState(
    issue.cycle?.status === "completed",
  );
  const commentRef = useRef<HTMLTextAreaElement>(null);

  async function patch(changes: Record<string, unknown>) {
    setError("");
    setSaving(JSON.stringify(changes));
    try {
      const data = await request<{ issue: IssueDTO }>(
        `/api/issues/${issue.id}`,
        patchBody(changes),
      );
      setLocked(data.issue.cycle?.status === "completed");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save change");
    } finally {
      setSaving("");
    }
  }

  async function addComment(event: FormEvent) {
    event.preventDefault();
    if (!comment.trim()) return;
    setBusy(true);
    setError("");
    try {
      await request(`/api/issues/${issue.id}/comments`, jsonBody({ content: comment }));
      setComment("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add comment");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Delete ${issue.key}? This cannot be undone.`)) return;
    setBusy(true);
    try {
      await request(`/api/issues/${issue.id}`, { method: "DELETE" });
      router.push("/issues");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete issue");
      setBusy(false);
    }
  }

  useEffect(() => {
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
      if (locked) return;
      const key = event.key.toLowerCase();
      if (key === "a") {
        event.preventDefault();
        void patch({ assignee: viewerId });
      } else if (key === "s") {
        event.preventDefault();
        const index = ISSUE_STATUSES.indexOf(issue.status);
        void patch({ status: ISSUE_STATUSES[(index + 1) % ISSUE_STATUSES.length] });
      } else if (key === "p") {
        event.preventDefault();
        const index = PRIORITIES.indexOf(issue.priority);
        void patch({ priority: PRIORITIES[(index + 1) % PRIORITIES.length] });
      } else if (key === "m") {
        event.preventDefault();
        commentRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    <>
      <div className="mb-5">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-[12px] text-muted">
          <Link href="/issues" className="hover:text-accent">Issues</Link>
          <Icon name="chevronRight" className="h-3 w-3" />
          <span className="font-key">{issue.key}</span>
          <span className="pill">{issue.status.replace("_", " ")}</span>
        </div>
        <h1 className="text-[25px] font-semibold leading-tight tracking-[-0.035em] text-ink">{issue.title}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <StatusBadge status={issue.status} />
          <PriorityMark priority={issue.priority} />
          <span className="text-[11px] text-muted">Updated {formatDate(issue.updatedAt)}</span>
        </div>
      </div>

      {error && <p role="alert" className="mb-4 rounded-md bg-accent-soft px-3 py-2 text-[12px] text-[#9c3b1a]">{error}</p>}
      {locked && (
        <p className="mb-4 rounded-md border border-line bg-surface px-3 py-2 text-[12px] text-muted">
          This issue is in a completed cycle and locked. Move it to an open cycle to edit it.
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <section className="card px-5 py-5">
            <h2 className="section-title mb-3">Description</h2>
            <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-ink">
              {issue.description || "No description yet. Add context in the properties panel."}
            </p>
          </section>

          <section className="card px-5 py-5">
            <h2 className="text-[14px] font-semibold">Conversation</h2>
            <ul className="mt-4 space-y-4">
              {comments.length === 0 && (
                <li className="rounded-md border border-dashed border-line px-4 py-6 text-center text-[12px] text-muted">
                  No comments yet. Start the conversation below.
                </li>
              )}
              {comments.map((item) => (
                <li key={item.id} className="flex gap-3">
                  <Avatar user={item.author} size={28} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-[12px] font-semibold">{item.author?.name ?? "Former member"}</span>
                      <span className="text-[10px] text-muted">{formatDate(item.createdAt)}</span>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-[13px] leading-relaxed text-ink">{item.content}</p>
                  </div>
                </li>
              ))}
            </ul>
            <form onSubmit={addComment} className="mt-5 border-t border-line pt-4">
              <label className="label-text" htmlFor="comment-content">Add a comment</label>
              <textarea
                id="comment-content"
                ref={commentRef}
                className="input textarea"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share an update or ask a question…"
                required
              />
              <button type="submit" disabled={busy || !comment.trim()} className="btn btn-primary mt-2">
                <Icon name="comment" className="h-4 w-4" /> {busy ? "Posting…" : "Post comment"}
              </button>
            </form>
          </section>

          <section className="card px-5 py-5">
            <h2 className="text-[14px] font-semibold">Activity</h2>
            <ol className="mt-4 space-y-3">
              {activity.length === 0 && <li className="text-[12px] text-muted">No activity recorded yet.</li>}
              {activity.map((item) => (
                <li key={item.id} className="flex gap-3 text-[12px]">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-canvas text-muted">
                    <Icon name="activity" className="h-3 w-3" />
                  </span>
                  <span className="text-muted">
                    <strong className="font-semibold text-ink">{item.actor?.name ?? "Someone"}</strong>{" "}
                    {activityText(item.action)}
                    {item.from && item.to && (
                      <> · <span className="font-key">{item.from || "—"}</span> → <span className="font-key">{item.to || "—"}</span></>
                    )}
                    <span className="ml-2 text-[10px]">{formatDate(item.createdAt)}</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="card h-fit px-5 py-5">
          <h2 className="mb-4 text-[14px] font-semibold">Properties</h2>
          <div className="space-y-3">
            <div>
              <label className="label-text" htmlFor="detail-status">Status</label>
              <select id="detail-status" className="input" value={issue.status} disabled={locked} onChange={(e) => patch({ status: e.target.value })}>
                {ISSUE_STATUSES.map((item) => <option key={item} value={item}>{STATUS_LABELS[item]}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text" htmlFor="detail-priority">Priority</label>
              <select id="detail-priority" className="input" value={issue.priority} disabled={locked} onChange={(e) => patch({ priority: e.target.value })}>
                {PRIORITIES.map((item) => <option key={item} value={item}>{PRIORITY_LABELS[item]}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text" htmlFor="detail-assignee">Assignee</label>
              <select id="detail-assignee" className="input" value={issue.assignee?.id ?? ""} disabled={locked} onChange={(e) => patch({ assignee: e.target.value || null })}>
                <option value="">Unassigned</option>
                {members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text" htmlFor="detail-cycle">Cycle</label>
              <select id="detail-cycle" className="input" value={issue.cycle?.id ?? ""} onChange={(e) => patch({ cycle: e.target.value || null })}>
                <option value="">No cycle</option>
                {cycles.filter((item) => item.status !== "completed").map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text" htmlFor="detail-project">Project</label>
              <select id="detail-project" className="input" value={issue.project?.id ?? ""} disabled={locked} onChange={(e) => patch({ project: e.target.value || null })}>
                <option value="">No project</option>
                {projects.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text" htmlFor="detail-estimate">Estimate</label>
              <input id="detail-estimate" className="input" type="number" min={0} max={1000} value={issue.estimate} disabled={locked} onChange={(e) => patch({ estimate: Number(e.target.value) })} />
            </div>
            <div>
              <label className="label-text" htmlFor="detail-due">Due date</label>
              <input id="detail-due" className="input" type="date" value={issue.dueDate?.slice(0, 10) ?? ""} disabled={locked} onChange={(e) => patch({ dueDate: e.target.value ? new Date(`${e.target.value}T12:00:00Z`).toISOString() : null })} />
            </div>
            <div>
              <label className="label-text" htmlFor="detail-team">Team</label>
              <select id="detail-team" className="input" value={issue.teamId} onChange={(e) => patch({ teamId: e.target.value })}>
                {teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
              </select>
            </div>
            <div>
              <span className="label-text">Labels</span>
              <div className="flex flex-wrap gap-1.5">
                {labels.length === 0 && <span className="text-[11px] text-muted">No labels in this team.</span>}
                {labels.map((label) => {
                  const active = issue.labels.some((item) => item.id === label.id);
                  return (
                    <button
                      key={label.id}
                      type="button"
                      disabled={locked}
                      onClick={() => patch({
                        labels: active
                          ? issue.labels.filter((item) => item.id !== label.id).map((item) => item.id)
                          : [...issue.labels.map((item) => item.id), label.id],
                      })}
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold disabled:opacity-50 ${active ? "border-accent bg-accent-soft text-accent" : "border-line text-muted"}`}
                    >
                      {label.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          {saving && <p className="mt-3 text-[11px] text-muted">Saving…</p>}
          <div className="mt-5 border-t border-line pt-4">
            <p className="section-title mb-2">Shortcuts</p>
            <div className="flex flex-wrap gap-1.5 text-[10px] text-muted">
              {[["A", "assign to me"], ["S", "next status"], ["P", "next priority"], ["M", "comment"]].map(([key, label]) => (
                <span key={key} className="pill"><kbd className="font-key">{key}</kbd> {label}</span>
              ))}
            </div>
          </div>
          <button type="button" onClick={remove} disabled={busy} className="btn btn-quiet mt-4 w-full text-[#9c3b1a] hover:bg-accent-soft">
            <Icon name="trash" className="h-4 w-4" /> Delete issue
          </button>
        </aside>
      </div>
    </>
  );
}
