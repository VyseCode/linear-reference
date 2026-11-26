import Link from "next/link";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getMyIssues, getStats, getTeamsForUser, getVelocity } from "@/lib/queries";
import { Avatar, EmptyState, IssueLink, PageHeader, PriorityMark, ProgressBar, StatCard, StatusBadge, formatDate } from "@/components/ui";
import { Icon } from "@/components/Icons";

export const metadata = { title: "Dashboard — Orbit" };

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) return null;
  await connectDB();
  const teams = await getTeamsForUser(session.userId);
  const [myIssues, stats, velocity] = teams.length
    ? await Promise.all([
        getMyIssues(session.userId, { limit: 8 }),
        getStats(teams[0].id, session.userId),
        getVelocity(teams[0].id),
      ])
    : [[], null, []];

  const firstName = session.email.split("@")[0];

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title={`Good to see you, ${firstName}`}
        description="Here is what needs your attention across your teams today."
        actions={
          <Link href="/issues/new" className="btn btn-primary">
            <Icon name="plus" className="h-4 w-4" /> New issue
          </Link>
        }
      />

      {teams.length === 0 ? (
        <EmptyState
          icon="teams"
          title="Create your first team"
          description="Teams group your projects, cycles and issues. Once you have one, your dashboard will fill up with real work."
          action={
            <Link href="/teams" className="btn btn-primary">
              Create a team <Icon name="chevronRight" className="h-4 w-4" />
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Open issues" value={stats?.openIssues ?? 0} hint={`In ${teams[0].name}`} icon="issues" />
            <StatCard label="Assigned to you" value={stats?.assignedToMe ?? 0} hint="Still open" icon="user" />
            <StatCard label="In progress" value={stats?.inProgress ?? 0} hint="Actively being worked on" icon="bolt" />
            <StatCard label="Done this cycle" value={stats?.completedThisCycle ?? 0} hint={stats?.cycleName ?? "No active cycle"} icon="check" />
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-[1.55fr_1fr]">
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <div>
                  <h2 className="text-[14px] font-semibold text-ink">My issues</h2>
                  <p className="mt-0.5 text-[11px] text-muted">Assigned to you, most recently updated</p>
                </div>
                <Link href="/issues?assignee=me" className="text-[12px] font-semibold text-accent hover:underline">
                  View all
                </Link>
              </div>
              {myIssues.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <p className="text-[13px] font-medium text-ink">Nothing assigned to you right now</p>
                  <p className="mx-auto mt-1.5 max-w-xs text-[12px] text-muted">
                    Pick up an unassigned issue from the backlog or create one for yourself.
                  </p>
                  <Link href="/issues" className="btn btn-secondary mt-4">Browse issues</Link>
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {myIssues.map((issue) => (
                    <li key={issue.id} className="flex items-center gap-3 px-5 py-3">
                      <span className="font-key w-[68px] shrink-0 text-[11px] text-muted">{issue.key}</span>
                      <span className="min-w-0 flex-1">
                        <IssueLink issue={issue}>
                          <span className="block truncate text-[13px] font-medium text-ink">{issue.title}</span>
                        </IssueLink>
                        <span className="mt-0.5 flex items-center gap-2 text-[10px] text-muted">
                          <span>{formatDate(issue.dueDate)}</span>
                          {issue.project && <span>· {issue.project.name}</span>}
                        </span>
                      </span>
                      <PriorityMark priority={issue.priority} />
                      <StatusBadge status={issue.status} />
                      <Avatar user={issue.assignee} size={22} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card px-5 py-4">
              <div className="mb-5">
                <h2 className="text-[14px] font-semibold text-ink">Team velocity</h2>
                <p className="mt-0.5 text-[11px] text-muted">Completed versus committed, per cycle</p>
              </div>
              {velocity.length === 0 ? (
                <p className="py-8 text-center text-[12px] text-muted">No cycles yet for this team.</p>
              ) : (
                <ul className="space-y-4">
                  {velocity.map((point) => {
                    const percent = point.total === 0 ? 0 : Math.round((point.completed / point.total) * 100);
                    return (
                      <li key={point.cycleId}>
                        <div className="mb-1.5 flex items-center justify-between text-[12px]">
                          <span className="font-medium text-ink">{point.cycleName}</span>
                          <span className="tabular text-muted">{point.completed}/{point.total} done</span>
                        </div>
                        <ProgressBar value={percent} />
                      </li>
                    );
                  })}
                </ul>
              )}
              <Link href="/cycles" className="mt-6 inline-flex items-center gap-1 text-[12px] font-semibold text-accent hover:underline">
                All cycles <Icon name="chevronRight" className="h-3.5 w-3.5" />
              </Link>
            </section>
          </div>
        </>
      )}
    </>
  );
}
