"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Icon } from "@/components/Icons";
import { Avatar, EmptyState, ProgressBar } from "@/components/ui";
import { jsonBody, request } from "@/lib/client";
import type { CycleDTO, ProjectDTO, TeamDTO } from "@/lib/types";

export function TeamsView({ teams }: { teams: TeamDTO[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function create(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await request<{ team: { id: string } }>(
        "/api/teams",
        jsonBody({ name, key, description }),
      );
      setName("");
      setKey("");
      setDescription("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create team");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[14px] font-semibold">Your teams</h2>
          <span className="tabular text-[11px] text-muted">{teams.length} total</span>
        </div>
        {teams.length === 0 ? (
          <EmptyState
            icon="teams"
            title="No teams yet"
            description="Create a team to start organizing projects, cycles and issues. You will be its first admin."
          />
        ) : (
          <ul className="space-y-3">
            {teams.map((team) => (
              <li key={team.id}>
                <Link
                  href={`/teams/${team.id}`}
                  className="card block px-5 py-4 transition-colors hover:border-accent"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rail font-key text-[11px] font-bold text-white">
                      {team.key.slice(0, 2)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[14px] font-semibold text-ink">{team.name}</h3>
                        <span className="pill font-key">{team.key}</span>
                      </div>
                      <p className="mt-1 text-[12px] text-muted">
                        {team.description || "No description yet."}
                      </p>
                    </div>
                    <Icon name="chevronRight" className="mt-2 h-4 w-4 shrink-0 text-muted" />
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-line pt-3 text-[11px] text-muted">
                    <span className="tabular">{team.issueCount} issues</span>
                    <span className="tabular">{team.members.length} members</span>
                    <span className="flex -space-x-1.5">
                      {team.members.slice(0, 5).map((member) => (
                        <span key={member.id} className="rounded-full ring-2 ring-surface">
                          <Avatar user={member} size={20} />
                        </span>
                      ))}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <aside className="card h-fit px-5 py-5">
        <h2 className="text-[14px] font-semibold">Create a team</h2>
        <p className="mt-1 text-[12px] text-muted">
          A short key prefixes every issue, like ENG-24.
        </p>
        <form onSubmit={create} className="mt-4 space-y-3">
          <div>
            <label className="label-text" htmlFor="team-name">Team name</label>
            <input id="team-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Engineering" required minLength={2} />
          </div>
          <div>
            <label className="label-text" htmlFor="team-key">Key</label>
            <input id="team-key" className="input font-key uppercase" value={key} onChange={(e) => setKey(e.target.value.toUpperCase())} placeholder="ENG" maxLength={8} required />
          </div>
          <div>
            <label className="label-text" htmlFor="team-desc">Description</label>
            <textarea id="team-desc" className="input textarea" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What does this team own?" />
          </div>
          {error && <p role="alert" className="rounded-md bg-accent-soft px-3 py-2 text-[12px] text-[#9c3b1a]">{error}</p>}
          <button type="submit" disabled={busy} className="btn btn-primary w-full">
            <Icon name="plus" className="h-4 w-4" /> {busy ? "Creating…" : "Create team"}
          </button>
        </form>
      </aside>
    </div>
  );
}

export function TeamDetailView({
  team,
  viewerId,
  projects,
  cycles,
}: {
  team: TeamDTO;
  viewerId: string;
  projects: ProjectDTO[];
  cycles: CycleDTO[];
}) {
  const router = useRouter();
  const isAdmin = team.members.some(
    (member) => member.id === viewerId && member.role === "admin",
  );
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "member">("member");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState("");

  async function addMember(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await request(`/api/teams/${team.id}/members`, jsonBody({ email, role }));
      setEmail("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add member");
    } finally {
      setBusy(false);
    }
  }

  async function removeMember(userId: string) {
    setRemoving(userId);
    setError("");
    try {
      await request(`/api/teams/${team.id}/members/${userId}`, { method: "DELETE" });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove member");
    } finally {
      setRemoving("");
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-5">
        <section className="card px-5 py-5">
          <h2 className="text-[14px] font-semibold">Members</h2>
          <p className="mt-1 text-[12px] text-muted">
            Members can create and work on issues. Admins manage members, labels and cycles.
          </p>
          <ul className="mt-4 divide-y divide-line">
            {team.members.map((member) => (
              <li key={member.id} className="flex items-center gap-3 py-2.5">
                <Avatar user={member} size={30} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium">{member.name}</span>
                  <span className="block truncate text-[11px] text-muted">{member.email}</span>
                </span>
                <span className={`pill ${member.role === "admin" ? "border-accent text-accent" : ""}`}>
                  {member.role}
                </span>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => removeMember(member.id)}
                    disabled={removing === member.id}
                    aria-label={`Remove ${member.name}`}
                    className="btn btn-quiet h-8 w-8 px-0 text-muted hover:text-accent disabled:opacity-50"
                  >
                    <Icon name="close" className="h-4 w-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
          {error && <p role="alert" className="mt-3 rounded-md bg-accent-soft px-3 py-2 text-[12px] text-[#9c3b1a]">{error}</p>}
          {isAdmin && (
            <form onSubmit={addMember} className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
              <input
                aria-label="Member email"
                className="input flex-1"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="teammate@company.com"
                required
              />
              <select aria-label="Member role" className="input w-24" value={role} onChange={(e) => setRole(e.target.value as "admin" | "member")}>
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
              <button type="submit" disabled={busy} className="btn btn-secondary">
                <Icon name="plus" className="h-4 w-4" /> Add
              </button>
            </form>
          )}
        </section>

        <section className="card px-5 py-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[14px] font-semibold">Projects</h2>
            <Link href="/projects" className="text-[12px] font-semibold text-accent hover:underline">All projects</Link>
          </div>
          {projects.length === 0 ? (
            <p className="py-6 text-center text-[12px] text-muted">No projects in this team yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {projects.map((project) => (
                <li key={project.id}>
                  <Link href={`/projects/${project.id}`} className="flex items-center gap-3 py-2.5 hover:text-accent">
                    <Icon name="project" className="h-4 w-4 text-muted" />
                    <span className="flex-1 truncate text-[13px] font-medium">{project.name}</span>
                    <span className="pill">{project.status.replace("_", " ")}</span>
                    <span className="tabular text-[11px] text-muted">{project.issueCount} issues</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card h-fit px-5 py-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[14px] font-semibold">Cycles</h2>
          <Link href="/cycles" className="text-[12px] font-semibold text-accent hover:underline">All cycles</Link>
        </div>
        {cycles.length === 0 ? (
          <p className="py-6 text-center text-[12px] text-muted">No cycles in this team yet.</p>
        ) : (
          <ul className="space-y-4">
            {cycles.map((cycle) => (
              <li key={cycle.id}>
                <Link href={`/cycles/${cycle.id}`} className="block hover:text-accent">
                  <div className="mb-1.5 flex items-center justify-between text-[12px]">
                    <span className="font-medium">{cycle.name}</span>
                    <span className={`pill ${cycle.status === "active" ? "border-accent text-accent" : ""}`}>{cycle.status}</span>
                  </div>
                  <ProgressBar value={cycle.progress} />
                  <p className="tabular mt-1.5 text-[10px] text-muted">{cycle.doneCount}/{cycle.issueCount} done</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
