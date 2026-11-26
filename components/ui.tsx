import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/Icons";
import type { IssueStatus, Priority } from "@/lib/constants";
import { PRIORITY_LABELS, STATUS_LABELS } from "@/lib/constants";
import type { LabelDTO, UserDTO } from "@/lib/types";

const statusStyles: Record<IssueStatus, { bg: string; color: string; dot: string }> = {
  backlog: { bg: "#eeeff1", color: "#5c626d", dot: "#9aa0aa" },
  todo: { bg: "#eaecfb", color: "#4655bd", dot: "#5b6ad9" },
  in_progress: { bg: "#f8efd9", color: "#8a6418", dot: "#c29127" },
  in_review: { bg: "#f2eaf8", color: "#774ba0", dot: "#8a5ab8" },
  done: { bg: "#e5f3ed", color: "#25694f", dot: "#2f7d63" },
  canceled: { bg: "#eeeff1", color: "#8a8f99", dot: "#b0b4bb" },
};

const priorityStyles: Record<Priority, string> = {
  none: "#a8abb2",
  low: "#6d7380",
  medium: "#a8791f",
  high: "#b4553f",
  urgent: "#c9532a",
};

export function Avatar({
  user,
  size = 24,
}: {
  user: UserDTO | null;
  size?: number;
}) {
  if (!user) {
    return (
      <span
        className="inline-flex shrink-0 items-center justify-center rounded-full border border-dashed border-line bg-canvas text-muted"
        style={{ width: size, height: size, fontSize: size * 0.42 }}
        title="Unassigned"
        aria-label="Unassigned"
      >
        ?
      </span>
    );
  }
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white"
      style={{ width: size, height: size, background: user.avatarColor, fontSize: size * 0.42 }}
      title={user.name}
      aria-label={user.name}
    >
      {user.name.slice(0, 1).toUpperCase()}
    </span>
  );
}

export function StatusBadge({ status }: { status: IssueStatus }) {
  const style = statusStyles[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold"
      style={{ background: style.bg, color: style.color }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: style.dot }} />
      {STATUS_LABELS[status]}
    </span>
  );
}

export function PriorityMark({ priority }: { priority: Priority }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 text-[11px] font-semibold"
      style={{ color: priorityStyles[priority] }}
      title={PRIORITY_LABELS[priority]}
    >
      <span className="flex items-end gap-[2px]" aria-hidden="true">
        {[1, 2, 3].map((bar) => (
          <span
            key={bar}
            className="w-[3px] rounded-sm"
            style={{
              height: 3 + bar * 2,
              background: priority === "none" ? "#d2d4d9" : bar <= (priority === "urgent" ? 3 : priority === "high" ? 3 : priority === "medium" ? 2 : 1) ? priorityStyles[priority] : "#d2d4d9",
            }}
          />
        ))}
      </span>
      {PRIORITY_LABELS[priority]}
    </span>
  );
}

export function LabelPill({ label }: { label: LabelDTO }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold"
      style={{ borderColor: `${label.color}55`, color: label.color, background: `${label.color}12` }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: label.color }} />
      {label.name}
    </span>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        {eyebrow && <p className="section-title mb-1.5">{eyebrow}</p>}
        <h1 className="text-[24px] font-semibold tracking-[-0.035em] text-ink sm:text-[27px]">
          {title}
        </h1>
        {description && <p className="mt-1.5 max-w-2xl text-[13px] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: IconName;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
      <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: number;
  hint: string;
  icon: IconName;
}) {
  return (
    <div className="card px-4 py-4">
      <div className="flex items-center justify-between">
        <p className="text-[12px] font-medium text-muted">{label}</p>
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-canvas text-muted">
          <Icon name={icon} className="h-3.5 w-3.5" />
        </span>
      </div>
      <p className="tabular mt-2 text-[28px] font-semibold leading-none tracking-[-0.04em] text-ink">
        {value}
      </p>
      <p className="mt-2 text-[11px] text-muted">{hint}</p>
    </div>
  );
}

export function ProgressBar({ value }: { value: number }) {
  return (
    <span className="block h-1.5 w-full overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </span>
  );
}

export function formatDate(iso: string | null): string {
  if (!iso) return "No date";
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function activityText(action: string): string {
  const map: Record<string, string> = {
    created: "created this issue",
    status_changed: "changed status",
    priority_changed: "changed priority",
    assignee_changed: "changed assignee",
    label_added: "added a label",
    label_removed: "removed a label",
    comment_added: "left a comment",
    cycle_changed: "changed cycle",
    project_changed: "changed project",
    due_date_changed: "changed due date",
    estimate_changed: "changed estimate",
    title_changed: "renamed this issue",
    moved_team: "moved this issue",
  };
  return map[action] ?? action.replace(/_/g, " ");
}

export function IssueLink({
  issue,
  children,
}: {
  issue: { id: string; key: string };
  children: ReactNode;
}) {
  return (
    <Link href={`/issues/${issue.id}`} className="hover:text-accent hover:underline">
      {children}
    </Link>
  );
}
