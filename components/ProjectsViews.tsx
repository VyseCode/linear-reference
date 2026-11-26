"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Icon } from "@/components/Icons";
import { EmptyState, LabelPill, PriorityMark, StatusBadge, formatDate } from "@/components/ui";
import { jsonBody, patchBody, request } from "@/lib/client";
import type { ProjectStatus } from "@/lib/constants";
import type { IssueDTO, ProjectDTO, TeamDTO } from "@/lib/types";

const statusOptions = ["planned", "active", "completed", "canceled"];

export function ProjectsView({
  projects,
  teams,
}: {
  projects: ProjectDTO[];
  teams: TeamDTO[];
}) {
  const router = useRouter();
  const [teamId, setTeamId] = useState(teams[0]?.id ?? "");
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [description, setDescription] = useState("");
  const [lead, setLead] = useState("");
  const [status, setStatus] = useState("planned");
  const [targetDate, setTargetDate] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const members = teams.find((team) => team.id === teamId)?.members ?? [];

  async function create(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await request("/api/projects", jsonBody({
        teamId, name, key, description,
        lead: lead || null,
        status,
        targetDate: targetDate ? new Date(`${targetDate}T12:00:00Z`).toISOString() : null,
      }));
      setName(""); setKey(""); setDescription(""); setLead(""); setTargetDate("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create project");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[14px] font-semibold">All projects</h2>
          <span className="tabular text-[11px] text-muted">{projects.length} total</span>
        </div>
        {projects.length === 0 ? (
          <EmptyState
            icon="project"
            title="No projects yet"
            description="Projects group related issues around a goal and a target date."
          />
        ) : (
          <ul className="space-y-3">
            {projects.map((project) => (
              <li key={project.id}>
                <Link href={`/projects/${project.id}`} className="card block px-5 py-4 hover:border-accent">
                  <div className="flex flex-wrap items-center gap-2">
                    <Icon name="project" className="h-4 w-4 text-muted" />
                    <h3 className="text-[14px] font-semibold">{project.name}</h3>
                    <span className="pill font-key">{project.key}</span>
                    <span className={`pill ${project.status === "active" ? "border-accent text-accent" : ""}`}>{project.status}</span>
                  </div>
                  <p className="mt-2 text-[12px] text-muted">{project.description || "No description yet."}</p>
                  <div className="mt-3 flex flex-wrap gap-4 border-t border-line pt-3 text-[11px] text-muted">
                    <span>{project.teamName}</span>
                    <span className="tabular">{project.issueCount} issues</span>
                    {project.lead && <span>Lead: {project.lead.name}</span>}
                    <span>Target: {formatDate(project.targetDate)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <aside className="card h-fit px-5 py-5">
        <h2 className="text-[14px] font-semibold">New project</h2>
        <p className="mt-1 text-[12px] text-muted">Needs an existing team.</p>
        {teams.length === 0 ? (
          <Link href="/teams" className="btn btn-secondary mt-4">Create a team first</Link>
        ) : (
          <form onSubmit={create} className="mt-4 space-y-3">
            <div>
              <label className="label-text" htmlFor="project-team">Team</label>
              <select id="project-team" className="input" value={teamId} onChange={(e) => { setTeamId(e.target.value); setLead(""); }}>
                {teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text" htmlFor="project-name">Name</label>
              <input id="project-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Checkout Revamp" required minLength={2} />
            </div>
            <div>
              <label className="label-text" htmlFor="project-key">Key</label>
              <input id="project-key" className="input font-key uppercase" value={key} onChange={(e) => setKey(e.target.value.toUpperCase())} placeholder="CHECKOUT" required />
            </div>
            <div>
              <label className="label-text" htmlFor="project-lead">Lead</label>
              <select id="project-lead" className="input" value={lead} onChange={(e) => setLead(e.target.value)}>
                <option value="">No lead</option>
                {members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text" htmlFor="project-status">Status</label>
              <select id="project-status" className="input" value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)}>
                {statusOptions.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text" htmlFor="project-date">Target date</label>
              <input id="project-date" className="input" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
            </div>
            <div>
              <label className="label-text" htmlFor="project-desc">Description</label>
              <textarea id="project-desc" className="input textarea" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            {error && <p role="alert" className="rounded-md bg-accent-soft px-3 py-2 text-[12px] text-[#9c3b1a]">{error}</p>}
            <button type="submit" disabled={busy || !teamId} className="btn btn-primary w-full">
              <Icon name="plus" className="h-4 w-4" /> {busy ? "Creating…" : "Create project"}
            </button>
          </form>
        )}
      </aside>
    </div>
  );
}

export function ProjectDetailView({
  project,
  members,
  issues,
}: {
  project: ProjectDTO;
  members: Array<{ id: string; name: string }>;
  issues: IssueDTO[];
}) {
  const router = useRouter();
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description);
  const [status, setStatus] = useState(project.status);
  const [lead, setLead] = useState(project.lead?.id ?? "");
  const [targetDate, setTargetDate] = useState(
    project.targetDate ? project.targetDate.slice(0, 10) : "",
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await request(`/api/projects/${project.id}`, patchBody({
        name, description, status,
        lead: lead || null,
        targetDate: targetDate ? new Date(`${targetDate}T12:00:00Z`).toISOString() : null,
      }));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save changes");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Delete "${project.name}"? Issues will remain but lose the project link.`)) return;
    setDeleting(true);
    setError("");
    try {
      await request(`/api/projects/${project.id}`, { method: "DELETE" });
      router.push("/projects");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete project");
      setDeleting(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div>
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="text-[14px] font-semibold">Issues in this project</h2>
            <span className="tabular text-[11px] text-muted">{issues.length} shown</span>
          </div>
          {issues.length === 0 ? (
            <div className="px-5 py-12 text-center text-[12px] text-muted">No issues linked to this project yet.</div>
          ) : (
            <ul className="divide-y divide-line">
              {issues.map((issue) => (
                <li key={issue.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <Link href={`/issues/${issue.id}`} className="font-key w-[72px] shrink-0 text-[11px] text-muted hover:text-accent">{issue.key}</Link>
                  <Link href={`/issues/${issue.id}`} className="min-w-0 flex-1 truncate text-[13px] font-medium hover:text-accent">{issue.title}</Link>
                  {issue.labels.slice(0, 2).map((label) => <LabelPill key={label.id} label={label} />)}
                  <PriorityMark priority={issue.priority} />
                  <StatusBadge status={issue.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <aside className="card h-fit px-5 py-5">
        <h2 className="text-[14px] font-semibold">Project settings</h2>
        <form onSubmit={save} className="mt-4 space-y-3">
          <div>
            <label className="label-text" htmlFor="edit-project-name">Name</label>
            <input id="edit-project-name" className="input" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
          </div>
          <div>
            <label className="label-text" htmlFor="edit-project-desc">Description</label>
            <textarea id="edit-project-desc" className="input textarea" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div>
            <label className="label-text" htmlFor="edit-project-status">Status</label>
            <select id="edit-project-status" className="input" value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)}>
              {statusOptions.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>
          <div>
            <label className="label-text" htmlFor="edit-project-lead">Lead</label>
            <select id="edit-project-lead" className="input" value={lead} onChange={(e) => setLead(e.target.value)}>
              <option value="">No lead</option>
              {members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label-text" htmlFor="edit-project-date">Target date</label>
            <input id="edit-project-date" className="input" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
          </div>
          {error && <p role="alert" className="rounded-md bg-accent-soft px-3 py-2 text-[12px] text-[#9c3b1a]">{error}</p>}
          <button type="submit" disabled={saving} className="btn btn-primary w-full">
            <Icon name="check" className="h-4 w-4" /> {saving ? "Saving…" : "Save changes"}
          </button>
        </form>
        <button type="button" onClick={remove} disabled={deleting} className="btn btn-quiet mt-3 w-full text-[#9c3b1a] hover:bg-accent-soft">
          <Icon name="trash" className="h-4 w-4" /> {deleting ? "Deleting…" : "Delete project"}
        </button>
      </aside>
    </div>
  );
}
