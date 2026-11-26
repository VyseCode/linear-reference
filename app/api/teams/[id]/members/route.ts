import { getSession } from "@/lib/auth";
import { fail, handleError, isDuplicateKey, ok, readJson } from "@/lib/api";
import { checkTeamAdmin } from "@/lib/access";
import { connectDB } from "@/lib/db";
import { teamMemberSchema } from "@/lib/schemas";
import { Team } from "@/models/Team";
import { User } from "@/models/User";

export async function POST(
  request: Request,
  context: RouteContext<"/api/teams/[id]/members">,
) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    const access = await checkTeamAdmin(id, session.userId);
    if (!access.ok) return fail(access.error, access.status);

    const body = teamMemberSchema.parse(await readJson(request));
    await connectDB();
    const user = await User.findOne({ email: body.email })
      .select("name email avatarColor")
      .lean();
    if (!user) return fail("No account found with that email", 404);

    const team = await Team.findById(id);
    if (!team) return fail("Team not found", 404);
    if (team.members.some((member) => member.user.toString() === user._id.toString())) {
      return fail("That person is already a team member", 409);
    }
    team.members.push({
      user: user._id,
      role: body.role,
      joinedAt: new Date(),
    });
    await team.save();

    return ok(
      {
        member: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          avatarColor: user.avatarColor,
          role: body.role,
        },
      },
      201,
    );
  } catch (error) {
    if (isDuplicateKey(error)) return fail("That person is already a team member", 409);
    return handleError(error);
  }
}
