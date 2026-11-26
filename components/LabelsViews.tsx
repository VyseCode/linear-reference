"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Icon } from "@/components/Icons";
import { EmptyState } from "@/components/ui";
import { jsonBody, patchBody, request } from "@/lib/client";
import type { LabelDTO, TeamDTO } from "@/lib/types";

const palette = [
  "#c9532a", "#5b6ad9", "#2f7d63", "#8a5ab8", "#a8791f", "#b4553f", "#376b9e", "#6d7380",
];

export function LabelsView({
  labels,
  teams,
  activeTeamId,
  viewerId,
}: {
  labels: LabelDTO[];
  teams: TeamDTO[];
  activeTeamId: string | null;
  viewerId: string;
}) {
  const router = useRouter();
  const [teamId] = useState(activeTeamId ?? teams[0]?.id ?? "");
  const [name, setName] = useState("");
  const [color, setColor] = useState(palette[0]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState(palette[0]);

  const team = teams.find((item) => item.id === teamId);
  const isAdmin = Boolean(
    team?.members.some((member) => member.id === viewerId && member.role === "admin"),
  );

  async function create(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await request("/api/labels", jsonBody({ teamId, name, color }));
      setName("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create label");
    } finally {
      setBusy(false);
    }
  }

  function startEdit(label: LabelDTO) {
    setEditing(label.id);
    setEditName(label.name);
    setEditColor(label.color);
  }

  async function save(label: LabelDTO) {
    setError("");
    try {
      await request(`/api/labels/${label.id}`, patchBody({ name: editName, color: editColor }));
      setEditing(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update label");
    }
  }

  async function remove(label: LabelDTO) {
    if (!window.confirm(`Delete label "${label.name}"? It will be removed from issues.`)) return;
    setError("");
    try {
      await request(`/api/labels/${label.id}`, { method: "DELETE" });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete label");
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div>
        <div className="card mb-4 flex flex-wrap items-center gap-2 px-3 py-3">
          <label htmlFor="label-team" className="section-title">Team</label>
          <select id="label-team" className="input w-auto min-w-[150px]" value={teamId} onChange={(e) => router.push(`/labels?teamId=${e.target.value}`)}>
            {teams.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          <span className="tabular ml-auto text-[11px] text-muted">{labels.length} labels</span>
        </div>
        {error && <p role="alert" className="mb-3 rounded-md bg-accent-soft px-3 py-2 text-[12px] text-[#9c3b1a]">{error}</p>}
        {labels.length === 0 ? (
          <EmptyState icon="label" title="No labels yet" description="Labels add context and make it easy to filter similar issues." />
        ) : (
          <ul className="card divide-y divide-line px-5">
            {labels.map((label) => (
              <li key={label.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="h-3 w-3 rounded-full" style={{ background: label.color }} />
                {editing === label.id ? (
                  <>
                    <input aria-label="Label name" className="input h-8 w-40" value={editName} onChange={(e) => setEditName(e.target.value)} />
                    <input aria-label="Label color" className="h-8 w-10 cursor-pointer rounded border border-line" type="color" value={editColor} onChange={(e) => setEditColor(e.target.value)} />
                    <button type="button" className="btn btn-primary h-8" onClick={() => save(label)}><Icon name="check" className="h-3.5 w-3.5" /> Save</button>
                    <button type="button" className="btn btn-quiet h-8" onClick={() => setEditing(null)}>Cancel</button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 text-[13px] font-medium">{label.name}</span>
                    <span className="font-key text-[10px] text-muted">{label.color}</span>
                    {isAdmin && (
                      <>
                        <button type="button" className="btn btn-quiet h-8 w-8 px-0" onClick={() => startEdit(label)} aria-label={`Edit ${label.name}`}>
                          <Icon name="pencil" className="h-4 w-4" />
                        </button>
                        <button type="button" className="btn btn-quiet h-8 w-8 px-0 text-muted hover:text-accent" onClick={() => remove(label)} aria-label={`Delete ${label.name}`}>
                          <Icon name="trash" className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <aside className="card h-fit px-5 py-5">
        <h2 className="text-[14px] font-semibold">New label</h2>
        {!isAdmin ? (
          <p className="mt-2 text-[12px] text-muted">Only team admins can manage labels.</p>
        ) : (
          <form onSubmit={create} className="mt-4 space-y-3">
            <div>
              <label className="label-text" htmlFor="label-name">Name</label>
              <input id="label-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Bug" required maxLength={40} />
            </div>
            <div>
              <span className="label-text">Color</span>
              <div className="flex flex-wrap gap-2">
                {palette.map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-label={`Use color ${item}`}
                    aria-pressed={color === item}
                    onClick={() => setColor(item)}
                    className={`h-7 w-7 rounded-full border-2 ${color === item ? "border-ink" : "border-transparent"}`}
                    style={{ background: item }}
                  />
                ))}
                <input aria-label="Custom color" className="h-7 w-9 cursor-pointer rounded border border-line" type="color" value={color} onChange={(e) => setColor(e.target.value)} />
              </div>
            </div>
            {error && <p role="alert" className="rounded-md bg-accent-soft px-3 py-2 text-[12px] text-[#9c3b1a]">{error}</p>}
            <button type="submit" disabled={busy} className="btn btn-primary w-full">
              <Icon name="plus" className="h-4 w-4" /> {busy ? "Creating…" : "Create label"}
            </button>
          </form>
        )}
      </aside>
    </div>
  );
}
