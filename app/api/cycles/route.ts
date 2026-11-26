import { Types } from "mongoose";
import { getSession } from "@/lib/auth";
import { fail, handleError, isDuplicateKey, ok, readJson } from "@/lib/api";
import { checkTeamAccess, checkTeamAdmin } from "@/lib/access";
import { connectDB } from "@/lib/db";
import { getCycles } from "@/lib/queries";
import { cycleCreateSchema } from "@/lib/schemas";
import { Cycle } from "@/models/Cycle";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const teamId = new URL(request.url).searchParams.get("teamId");
    if (!teamId) return fail("teamId is required", 400);
    const access = await checkTeamAccess(teamId, session.userId);
    if (!access.ok) return fail(access.error, access.status);
    return ok({ cycles: await getCycles(teamId) });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const body = cycleCreateSchema.parse(await readJson(request));
    const access = await checkTeamAdmin(body.teamId, session.userId);
    if (!access.ok) return fail(access.error, access.status);
    if (new Date(body.endDate) <= new Date(body.startDate)) {
      return fail("End date must be after start date", 400);
    }
    await connectDB();

    if (body.status === "active") {
      await Cycle.updateMany(
        { team: body.teamId, status: "active" },
        { $set: { status: "completed" } },
      );
    }

    const cycle = await Cycle.create({
      name: body.name,
      team: new Types.ObjectId(body.teamId),
      startDate: new Date(body.startDate),
      endDate: new Date(body.endDate),
      status: body.status,
    });
    return ok({ cycle: { id: cycle._id.toString() } }, 201);
  } catch (error) {
    if (isDuplicateKey(error)) return fail("This team already has an active cycle", 409);
    return handleError(error);
  }
}
