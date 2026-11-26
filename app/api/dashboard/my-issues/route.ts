import { getSession } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { getMyIssues } from "@/lib/queries";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const params = new URL(request.url).searchParams;
    const status = params.get("status") ?? undefined;
    const limit = Number(params.get("limit") ?? 20);
    const issues = await getMyIssues(session.userId, {
      status,
      limit: Number.isFinite(limit) ? limit : 20,
    });
    return ok({ issues });
  } catch (error) {
    return handleError(error);
  }
}
