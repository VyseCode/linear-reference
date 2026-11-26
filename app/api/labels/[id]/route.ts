import { Types } from "mongoose";
import { getSession } from "@/lib/auth";
import { fail, handleError, isDuplicateKey, ok, readJson } from "@/lib/api";
import { checkTeamAdmin } from "@/lib/access";
import { connectDB } from "@/lib/db";
import { labelUpdateSchema } from "@/lib/schemas";
import { Issue } from "@/models/Issue";
import { Label } from "@/models/Label";

type Ctx = RouteContext<"/api/labels/[id]">;

export async function PATCH(request: Request, context: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return fail("Invalid label id", 400);
    const body = labelUpdateSchema.parse(await readJson(request));
    await connectDB();

    const label = await Label.findById(id);
    if (!label) return fail("Label not found", 404);
    const access = await checkTeamAdmin(label.team.toString(), session.userId);
    if (!access.ok) return fail(access.error, access.status);

    if (body.name) {
      const escaped = body.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const duplicate = await Label.exists({
        team: label.team,
        _id: { $ne: label._id },
        name: { $regex: new RegExp(`^${escaped}$`, "i") },
      });
      if (duplicate) {
        return fail("A label with that name already exists in this team", 409);
      }
      label.name = body.name;
    }
    if (body.color) label.color = body.color;
    await label.save();
    return ok({ ok: true });
  } catch (error) {
    if (isDuplicateKey(error)) {
      return fail("A label with that name already exists in this team", 409);
    }
    return handleError(error);
  }
}

export async function DELETE(_request: Request, context: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return fail("Invalid label id", 400);
    await connectDB();
    const label = await Label.findById(id).select("team").lean();
    if (!label) return fail("Label not found", 404);
    const access = await checkTeamAdmin(label.team.toString(), session.userId);
    if (!access.ok) return fail(access.error, access.status);

    await Issue.updateMany({ labels: id }, { $pull: { labels: id } });
    await Label.deleteOne({ _id: id });
    return ok({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
