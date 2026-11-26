import { getSession } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { getNotifications } from "@/lib/queries";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const notifications = await getNotifications(session.userId);
    return ok({ notifications });
  } catch (error) {
    return handleError(error);
  }
}
