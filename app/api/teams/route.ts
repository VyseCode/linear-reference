import { getSession } from "@/lib/auth";
import { fail, handleError, isDuplicateKey, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { getTeamsForUser } from "@/lib/queries";
import { teamCreateSchema } from "@/lib/schemas";
import { Team } from "@/models/Team";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const teams = await getTeamsForUser(session.userId);
    return ok({ teams });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const body = teamCreateSchema.parse(await readJson(request));
    await connectDB();

    const team = await Team.create({
      name: body.name,
      key: body.key,
      description: body.description,
      members: [{ user: session.userId, role: "admin", joinedAt: new Date() }],
    });

    return ok(
      { team: { id: team._id.toString(), name: team.name, key: team.key } },
      201,
    );
  } catch (error) {
    if (isDuplicateKey(error)) return fail("That team key is already taken", 409);
    return handleError(error);
  }
}
