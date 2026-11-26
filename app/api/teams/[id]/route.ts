import { getSession } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { checkTeamAccess } from "@/lib/access";
import { getTeamDetail } from "@/lib/queries";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/teams/[id]">,
) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    const access = await checkTeamAccess(id, session.userId);
    if (!access.ok) return fail(access.error, access.status);

    const team = await getTeamDetail(id);
    if (!team) return fail("Team not found", 404);
    return ok({ team });
  } catch (error) {
    return handleError(error);
  }
}
