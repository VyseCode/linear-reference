import { Types } from "mongoose";
import { getSession } from "@/lib/auth";
import { fail, handleError, isDuplicateKey, ok, readJson } from "@/lib/api";
import { checkTeamAccess, checkTeamAdmin } from "@/lib/access";
import { connectDB } from "@/lib/db";
import { getLabels } from "@/lib/queries";
import { labelCreateSchema } from "@/lib/schemas";
import { Label } from "@/models/Label";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const teamId = new URL(request.url).searchParams.get("teamId");
    if (!teamId) return fail("teamId is required", 400);
    const access = await checkTeamAccess(teamId, session.userId);
    if (!access.ok) return fail(access.error, access.status);
    return ok({ labels: await getLabels(teamId) });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const body = labelCreateSchema.parse(await readJson(request));
    const access = await checkTeamAdmin(body.teamId, session.userId);
    if (!access.ok) return fail(access.error, access.status);
    await connectDB();

    const escaped = body.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (
      await Label.exists({
        team: body.teamId,
        name: { $regex: new RegExp(`^${escaped}$`, "i") },
      })
    ) {
      return fail("A label with that name already exists in this team", 409);
    }

    const label = await Label.create({
      name: body.name,
      color: body.color,
      team: new Types.ObjectId(body.teamId),
    });
    return ok({ label: { id: label._id.toString() } }, 201);
  } catch (error) {
    if (isDuplicateKey(error)) {
      return fail("A label with that name already exists in this team", 409);
    }
    return handleError(error);
  }
}
