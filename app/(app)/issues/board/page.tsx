import { BoardView } from "@/components/IssuesViews";
import { PageHeader } from "@/components/ui";
import { checkTeamAccess } from "@/lib/access";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getBoard, getTeamsForUser } from "@/lib/queries";
import { Team } from "@/models/Team";

export const metadata = { title: "Board — Orbit" };

type Search = Record<string, string | string[] | undefined>;
function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function BoardPage(props: PageProps<"/issues/board">) {
  const search: Search = await props.searchParams;
  const session = await getSession();
  if (!session) return null;
  await connectDB();

  const filters = {
    q: first(search.q),
    priority: first(search.priority),
    assignee: first(search.assignee),
  };
  const requested = first(search.teamId);
  const teams = await getTeamsForUser(session.userId);
  let teamId: string | null =
    requested && teams.some((team) => team.id === requested) ? requested : null;
  if (!teamId) {
    const team = await Team.findOne({ "members.user": session.userId })
      .select("_id")
      .sort({ createdAt: 1 })
      .lean();
    teamId = team?._id.toString() ?? null;
  }
  if (teamId) {
    const access = await checkTeamAccess(teamId, session.userId);
    if (!access.ok) teamId = null;
  }

  const board = teamId
    ? await getBoard(teamId, {
        q: filters.q,
        priority: filters.priority ? [filters.priority] : undefined,
        assignee: filters.assignee,
      })
    : {
        backlog: [],
        todo: [],
        in_progress: [],
        in_review: [],
        done: [],
        canceled: [],
      };

  return (
    <>
      <PageHeader
        eyebrow="Tracking"
        title="Board"
        description="Drag issues between columns to change their status."
      />
      <BoardView board={board} teams={teams} filters={filters} teamId={teamId} />
    </>
  );
}
