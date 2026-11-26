import { Types } from "mongoose";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { checkTeamAdmin } from "@/lib/access";
import { connectDB } from "@/lib/db";
import { Team } from "@/models/Team";

export async function DELETE(
  _request: Request,
  context: RouteContext<"/api/teams/[id]/members/[userId]">,
) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id, userId } = await context.params;
    const access = await checkTeamAdmin(id, session.userId);
    if (!access.ok) return fail(access.error, access.status);
    if (!Types.ObjectId.isValid(userId)) return fail("Invalid member id", 400);

    await connectDB();
    const team = await Team.findById(id);
    if (!team) return fail("Team not found", 404);
    const member = team.members.find((item) => item.user.toString() === userId);
    if (!member) return fail("That person is not a team member", 404);

    if (member.role === "admin") {
      const admins = team.members.filter((item) => item.role === "admin");
      if (admins.length <= 1) {
        return fail("A team must keep at least one admin", 400);
      }
    }

    team.members = team.members.filter(
      (item) => item.user.toString() !== userId,
    ) as typeof team.members;
    await team.save();
    return ok({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
