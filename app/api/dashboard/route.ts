import { getSession } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { checkTeamAccess } from "@/lib/access";
import { connectDB } from "@/lib/db";
import { getStats } from "@/lib/queries";
import { Team } from "@/models/Team";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    let teamId = new URL(request.url).searchParams.get("teamId") ?? undefined;
    if (!teamId) {
      await connectDB();
      const team = await Team.findOne({ "members.user": session.userId })
        .select("_id")
        .sort({ createdAt: 1 })
        .lean();
      if (!team) return ok({ stats: null, teamId: null });
      teamId = team._id.toString();
    }
    const access = await checkTeamAccess(teamId, session.userId);
    if (!access.ok) return fail(access.error, access.status);
    return ok({ stats: await getStats(teamId, session.userId), teamId });
  } catch (error) {
    return handleError(error);
  }
}
