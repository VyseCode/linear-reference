import { Types } from "mongoose";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { checkTeamAccess, checkTeamAdmin } from "@/lib/access";
import { connectDB } from "@/lib/db";
import { getCycleDetail } from "@/lib/queries";
import { cycleUpdateSchema } from "@/lib/schemas";
import { Cycle } from "@/models/Cycle";
import { Issue } from "@/models/Issue";

type Ctx = RouteContext<"/api/cycles/[id]">;

export async function GET(_request: Request, context: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return fail("Invalid cycle id", 400);
    await connectDB();
    const cycle = await Cycle.findById(id).select("team").lean();
    if (!cycle) return fail("Cycle not found", 404);
    const access = await checkTeamAccess(cycle.team.toString(), session.userId);
    if (!access.ok) return fail(access.error, access.status);
    const detail = await getCycleDetail(id);
    return ok(detail);
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request, context: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return fail("Invalid cycle id", 400);
    const body = cycleUpdateSchema.parse(await readJson(request));
    await connectDB();

    const cycle = await Cycle.findById(id);
    if (!cycle) return fail("Cycle not found", 404);
    const access = await checkTeamAdmin(cycle.team.toString(), session.userId);
    if (!access.ok) return fail(access.error, access.status);

    const startDate = body.startDate ? new Date(body.startDate) : cycle.startDate;
    const endDate = body.endDate ? new Date(body.endDate) : cycle.endDate;
    if (endDate <= startDate) return fail("End date must be after start date", 400);

    if (body.status === "active") {
      await Cycle.updateMany(
        { team: cycle.team, status: "active", _id: { $ne: cycle._id } },
        { $set: { status: "completed" } },
      );
    }
    if (body.name !== undefined) cycle.name = body.name;
    if (body.startDate !== undefined) cycle.startDate = startDate;
    if (body.endDate !== undefined) cycle.endDate = endDate;
    if (body.status !== undefined) cycle.status = body.status;
    await cycle.save();
    return ok({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, context: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return fail("Invalid cycle id", 400);
    await connectDB();
    const cycle = await Cycle.findById(id).select("team status").lean();
    if (!cycle) return fail("Cycle not found", 404);
    const access = await checkTeamAdmin(cycle.team.toString(), session.userId);
    if (!access.ok) return fail(access.error, access.status);
    if (cycle.status === "active") {
      return fail("Complete the active cycle before deleting it", 400);
    }

    await Issue.updateMany({ cycle: id }, { $set: { cycle: null } });
    await Cycle.deleteOne({ _id: id });
    return ok({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
