import { Types } from "mongoose";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { checkTeamAccess } from "@/lib/access";
import { connectDB } from "@/lib/db";
import { getComments } from "@/lib/queries";
import { commentSchema } from "@/lib/schemas";
import { recordActivity } from "@/lib/activity";
import { notify } from "@/lib/notifications";
import { Comment } from "@/models/Comment";
import { Issue } from "@/models/Issue";

type Ctx = RouteContext<"/api/issues/[id]/comments">;

export async function GET(_request: Request, context: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return fail("Invalid issue id", 400);
    await connectDB();
    const issue = await Issue.findById(id).select("team").lean();
    if (!issue) return fail("Issue not found", 404);
    const access = await checkTeamAccess(issue.team.toString(), session.userId);
    if (!access.ok) return fail(access.error, access.status);
    return ok({ comments: await getComments(id) });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request, context: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return fail("Invalid issue id", 400);
    const body = commentSchema.parse(await readJson(request));
    await connectDB();

    const issue = await Issue.findById(id).select("team assignee reporter key").lean();
    if (!issue) return fail("Issue not found", 404);
    const access = await checkTeamAccess(issue.team.toString(), session.userId);
    if (!access.ok) return fail(access.error, access.status);

    const comment = await Comment.create({
      issue: id,
      author: session.userId,
      content: body.content,
    });
    await Issue.updateOne({ _id: id }, { $inc: { commentsCount: 1 } });
    await recordActivity({
      issue: id,
      actor: session.userId,
      action: "comment_added",
      to: comment._id.toString(),
    });

    const recipients = new Set(
      [issue.assignee?.toString(), issue.reporter?.toString()].filter(
        (value): value is string => Boolean(value),
      ),
    );
    for (const recipient of recipients) {
      await notify({
        recipient,
        actor: session.userId,
        issue: id,
        issueKey: issue.key,
        type: "commented",
      });
    }

    const comments = await getComments(id);
    return ok({ comment: comments[comments.length - 1] }, 201);
  } catch (error) {
    return handleError(error);
  }
}
