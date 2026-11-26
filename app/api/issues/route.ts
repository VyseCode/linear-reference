import { getSession } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { checkTeamAccess } from "@/lib/access";
import { connectDB } from "@/lib/db";
import { getIssueDetail, listIssues } from "@/lib/queries";
import { issueCreateSchema } from "@/lib/schemas";
import { logIssueCreate, validateIssueRefs } from "@/lib/issue-service";
import { Issue } from "@/models/Issue";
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
    const teamId = params.get("teamId") ?? undefined;
    let teamIds: string[] | undefined;
    if (teamId) {
      const access = await checkTeamAccess(teamId, session.userId);
      if (!access.ok) return fail(access.error, access.status);
    } else {
      await connectDB();
      const teams = await Team.find({ "members.user": session.userId })
        .select("_id")
        .lean();
      teamIds = teams.map((team) => team._id.toString());
    }
    const page = Number(params.get("page") ?? 1);
    const limit = Number(params.get("limit") ?? 20);
    const result = await listIssues({
      teamId,
      teamIds,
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
      page: Number.isFinite(page) ? page : 1,
      limit: Number.isFinite(limit) ? limit : 20,
    });
    return ok(result);
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const body = issueCreateSchema.parse(await readJson(request));
    const access = await checkTeamAccess(body.teamId, session.userId);
    if (!access.ok) return fail(access.error, access.status);

    await connectDB();
    const team = await Team.findById(body.teamId).select("key").lean();
    if (!team) return fail("Team not found", 404);

    const refError = await validateIssueRefs({
      teamId: body.teamId,
      assignee: body.assignee,
      labels: body.labels,
      cycle: body.cycle,
      project: body.project,
    });
    if (refError) return fail(refError, 400);

    const { nextIssueKey } = await import("@/lib/queries");
    const key = await nextIssueKey(body.teamId, team.key);
    const issue = await Issue.create({
      key,
      title: body.title,
      description: body.description,
      status: body.status,
      priority: body.priority,
      team: body.teamId,
      assignee: body.assignee ?? null,
      reporter: session.userId,
      labels: body.labels ?? [],
      estimate: body.estimate,
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
      cycle: body.cycle ?? null,
      project: body.project ?? null,
    });

    await logIssueCreate({
      issueId: issue._id.toString(),
      actor: session.userId,
      key,
      assignee: body.assignee ?? null,
    });

    const detail = await getIssueDetail(issue._id.toString());
    return ok({ issue: detail }, 201);
  } catch (error) {
    return handleError(error);
  }
}
