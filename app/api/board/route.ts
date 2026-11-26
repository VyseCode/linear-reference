import { getSession } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { checkTeamAccess } from "@/lib/access";
import { connectDB } from "@/lib/db";
import { getBoard } from "@/lib/queries";
import { Team } from "@/models/Team";

function csv(value: string | null): string[] | undefined {
  if (!value) return undefined;
  const items = value.split(",").map((item) => item.trim()).filter(Boolean);
  return items.length ? items : undefined;
}

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const params = new URL(request.url).searchParams;
    let teamId = params.get("teamId") ?? undefined;
    if (!teamId) {
      await connectDB();
      const team = await Team.findOne({ "members.user": session.userId })
        .select("_id")
        .sort({ createdAt: 1 })
        .lean();
      if (!team) return ok({ board: {}, teamId: null });
      teamId = team._id.toString();
    }
    const access = await checkTeamAccess(teamId, session.userId);
    if (!access.ok) return fail(access.error, access.status);

    const board = await getBoard(teamId, {
      viewerId: session.userId,
      status: csv(params.get("status")),
      priority: csv(params.get("priority")),
      assignee: params.get("assignee") ?? undefined,
      label: params.get("label") ?? undefined,
      cycle: params.get("cycle") ?? undefined,
      project: params.get("project") ?? undefined,
      q: params.get("q") ?? undefined,
      sort: params.get("sort") ?? undefined,
      order: params.get("order") ?? undefined,
    });
    return ok({ board, teamId });
  } catch (error) {
    return handleError(error);
  }
}
