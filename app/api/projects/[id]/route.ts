import { Types } from "mongoose";
import { getSession } from "@/lib/auth";
import { fail, handleError, isDuplicateKey, ok, readJson } from "@/lib/api";
import { checkTeamAccess, checkTeamAdmin } from "@/lib/access";
import { connectDB } from "@/lib/db";
import { getProjectDetail } from "@/lib/queries";
import { projectUpdateSchema } from "@/lib/schemas";
import { Issue } from "@/models/Issue";
import { Project } from "@/models/Project";
import { Team } from "@/models/Team";

type Ctx = RouteContext<"/api/projects/[id]">;

export async function GET(_request: Request, context: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return fail("Invalid project id", 400);
    await connectDB();
    const project = await Project.findById(id).select("team").lean();
    if (!project) return fail("Project not found", 404);
    const access = await checkTeamAccess(project.team.toString(), session.userId);
    if (!access.ok) return fail(access.error, access.status);
    const detail = await getProjectDetail(id);
    return ok({ project: detail });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request, context: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return fail("Invalid project id", 400);
    const body = projectUpdateSchema.parse(await readJson(request));
    await connectDB();

    const project = await Project.findById(id);
    if (!project) return fail("Project not found", 404);
    const access = await checkTeamAccess(project.team.toString(), session.userId);
    if (!access.ok) return fail(access.error, access.status);
    if (body.lead !== undefined && body.lead !== null) {
      const team = await Team.findById(project.team).select("members").lean();
      if (!team?.members.some((member) => member.user.toString() === body.lead)) {
        return fail("Project lead must be a team member", 400);
      }
    }

    if (body.name !== undefined) project.name = body.name;
    if (body.key !== undefined) project.key = body.key;
    if (body.description !== undefined) project.description = body.description;
    if (body.status !== undefined) project.status = body.status;
    if (body.lead !== undefined) {
      project.lead = body.lead ? new Types.ObjectId(body.lead) : null;
    }
    if (body.targetDate !== undefined) {
      project.targetDate = body.targetDate ? new Date(body.targetDate) : null;
    }
    await project.save();
    return ok({ project: { id: project._id.toString() } });
  } catch (error) {
    if (isDuplicateKey(error)) return fail("That project key already exists in this team", 409);
    return handleError(error);
  }
}

export async function DELETE(_request: Request, context: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return fail("Invalid project id", 400);
    await connectDB();
    const project = await Project.findById(id).select("team").lean();
    if (!project) return fail("Project not found", 404);
    const access = await checkTeamAdmin(project.team.toString(), session.userId);
    if (!access.ok) return fail(access.error, access.status);

    await Issue.updateMany({ project: id }, { $set: { project: null } });
    await Project.deleteOne({ _id: id });
    return ok({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
