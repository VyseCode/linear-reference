import { IssuesView } from "@/components/IssuesViews";
import { PageHeader } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { listIssues } from "@/lib/queries";
import { Team } from "@/models/Team";
import type { TeamDTO } from "@/lib/types";

export const metadata = { title: "Issues — Orbit" };

type Search = Record<string, string | string[] | undefined>;
function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function IssuesPage(props: PageProps<"/issues">) {
  const search: Search = await props.searchParams;
  const session = await getSession();
  if (!session) return null;
  await connectDB();

  const filters = {
    q: first(search.q),
    status: first(search.status),
    priority: first(search.priority),
    assignee: first(search.assignee),
    teamId: first(search.teamId),
    cycle: first(search.cycle),
    sort: first(search.sort),
    order: first(search.order),
  };
  const page = Number(first(search.page) ?? 1);

  const teamDocs = await Team.find({ "members.user": session.userId })
    .select("_id")
    .lean();
  const teamIds = teamDocs.map((team) => team._id.toString());
  const selected = filters.teamId && teamIds.includes(filters.teamId) ? filters.teamId : undefined;

  const result = await listIssues({
    q: filters.q,
    status: filters.status ? [filters.status] : undefined,
    priority: filters.priority ? [filters.priority] : undefined,
    assignee: filters.assignee,
    cycle: filters.cycle,
    sort: filters.sort,
    order: filters.order,
    teamId: selected,
    teamIds: selected ? undefined : teamIds,
    viewerId: session.userId,
    page: Number.isFinite(page) && page >= 1 ? page : 1,
    limit: 20,
  });

  const { getTeamsForUser } = await import("@/lib/queries");
  const teams: TeamDTO[] = await getTeamsForUser(session.userId);

  return (
    <>
      <PageHeader
        eyebrow="Tracking"
        title="Issues"
        description="Every piece of work, filterable and sortable across your teams."
      />
      <IssuesView result={result} teams={teams} filters={filters} viewerId={session.userId} />
    </>
  );
}
