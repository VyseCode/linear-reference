import { Types } from "mongoose";
import { getSession } from "@/lib/auth";
import { fail, handleError, isDuplicateKey, ok, readJson } from "@/lib/api";
import { checkTeamAccess, checkTeamAdmin } from "@/lib/access";
import { connectDB } from "@/lib/db";
import { getProjects } from "@/lib/queries";
import { projectCreateSchema } from "@/lib/schemas";
import { Project } from "@/models/Project";
import { Team } from "@/models/Team";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { searchParams } = new URL(request.url);
    const teamId = searchParams.get("teamId") ?? undefined;
    const status = searchParams.get("status") ?? undefined;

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

    const projects = await getProjects({ teamId, teamIds, status });
    return ok({ projects });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const body = projectCreateSchema.parse(await readJson(request));
    const access = await checkTeamAdmin(body.teamId, session.userId);
    if (!access.ok) return fail(access.error, access.status);

    await connectDB();
    if (body.lead) {
      const team = await Team.findById(body.teamId).select("members").lean();
      if (!team?.members.some((member) => member.user.toString() === body.lead)) {
        return fail("Project lead must be a team member", 400);
      }
    }

    const project = await Project.create({
      name: body.name,
      key: body.key,
      team: new Types.ObjectId(body.teamId),
      lead: body.lead ? new Types.ObjectId(body.lead) : null,
      description: body.description,
      status: body.status,
      targetDate: body.targetDate ? new Date(body.targetDate) : null,
    });
    return ok({ project: { id: project._id.toString() } }, 201);
  } catch (error) {
    if (isDuplicateKey(error)) return fail("That project key already exists in this team", 409);
    return handleError(error);
  }
}
