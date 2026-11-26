import { Types } from "mongoose";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Notification } from "@/models/Notification";

export async function POST(
  _request: Request,
  context: RouteContext<"/api/notifications/[id]/read">,
) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return fail("Invalid notification id", 400);
    await connectDB();
    const notification = await Notification.findById(id).select("recipient").lean();
    if (!notification) return fail("Notification not found", 404);
    if (notification.recipient.toString() !== session.userId) {
      return fail("You cannot update this notification", 403);
    }
    await Notification.updateOne({ _id: id }, { $set: { read: true } });
    return ok({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
