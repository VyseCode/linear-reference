import { Types } from "mongoose";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { checkTeamAccess } from "@/lib/access";
import { connectDB } from "@/lib/db";
import { getActivity } from "@/lib/queries";
import { Issue } from "@/models/Issue";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/issues/[id]/activity">,
) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return fail("Invalid issue id", 400);
    await connectDB();
    const issue = await Issue.findById(id).select("team").lean();
    if (!issue) return fail("Issue not found", 404);
    const access = await checkTeamAccess(issue.team.toString(), session.userId);
    if (!access.ok) return fail(access.error, access.status);
    return ok({ activity: await getActivity(id) });
  } catch (error) {
    return handleError(error);
  }
}
