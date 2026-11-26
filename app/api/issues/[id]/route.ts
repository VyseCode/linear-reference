import { Types } from "mongoose";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { checkTeamAccess } from "@/lib/access";
import { connectDB } from "@/lib/db";
import { getIssueDetail, nextIssueKey } from "@/lib/queries";
import { issueUpdateSchema } from "@/lib/schemas";
import {
  isCycleClosed,
  logIssueChanges,
  validateIssueRefs,
} from "@/lib/issue-service";
import { Activity } from "@/models/Activity";
import { Comment } from "@/models/Comment";
import { Cycle } from "@/models/Cycle";
import { Issue } from "@/models/Issue";
import { Label } from "@/models/Label";
import { Notification } from "@/models/Notification";
import { Project } from "@/models/Project";
import { Team } from "@/models/Team";

type Ctx = RouteContext<"/api/issues/[id]">;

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
    const detail = await getIssueDetail(id);
    return ok({ issue: detail });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request, context: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return fail("Invalid issue id", 400);
    const raw = (await readJson(request)) as Record<string, unknown>;
    const body = issueUpdateSchema.parse(raw);
    await connectDB();

    const issue = await Issue.findById(id);
    if (!issue) return fail("Issue not found", 404);
    const oldTeamId = issue.team.toString();
    const moving = Boolean(body.teamId && body.teamId !== oldTeamId);

    const oldAccess = await checkTeamAccess(oldTeamId, session.userId);
    if (!oldAccess.ok) return fail(oldAccess.error, oldAccess.status);
    if (moving) {
      const newAccess = await checkTeamAccess(body.teamId as string, session.userId);
      if (!newAccess.ok) return fail(newAccess.error, newAccess.status);
    }

    if (await isCycleClosed(issue.cycle)) {
      const allowed = new Set(["cycle", "teamId"]);
      const attempted = Object.keys(body).filter((key) => !allowed.has(key));
      if (attempted.length > 0) {
        return fail("Issues in a completed cycle are locked. Move them to an open cycle first.", 400);
      }
    }

    const targetTeamId = moving ? (body.teamId as string) : oldTeamId;
    const assignee =
      body.assignee !== undefined
        ? body.assignee
        : moving
          ? null
          : issue.assignee?.toString() ?? null;
    let labels =
      body.labels !== undefined
        ? body.labels
        : moving
          ? []
          : issue.labels.map((label) => label.toString());
    let cycle =
      body.cycle !== undefined ? body.cycle : moving ? null : issue.cycle?.toString() ?? null;
    let project =
      body.project !== undefined
        ? body.project
        : moving
          ? null
          : issue.project?.toString() ?? null;

    if (moving) {
      const teamMemberIds = await Team.findById(targetTeamId)
        .select("members.user")
        .lean();
      const memberIds = new Set(
        (teamMemberIds?.members ?? []).map((member) => member.user.toString()),
      );
      if (assignee && !memberIds.has(assignee)) {
        return fail("Assignee must be a member of the destination team", 400);
      }
      const validLabels = await Label.find({
        _id: { $in: labels },
        team: targetTeamId,
      })
        .select("_id")
        .lean();
      labels = validLabels.map((label) => label._id.toString());
      if (cycle) {
        const targetCycle = await Cycle.findOne({
          _id: cycle,
          team: targetTeamId,
          status: { $ne: "completed" },
        })
          .select("_id")
          .lean();
        if (!targetCycle) cycle = null;
      }
      if (project) {
        const targetProject = await Project.exists({
          _id: project,
          team: targetTeamId,
        });
        if (!targetProject) project = null;
      }
    }

    const refError = await validateIssueRefs({
      teamId: targetTeamId,
      assignee,
      labels,
      cycle,
      project,
    });
    if (refError) return fail(refError, 400);

    const changes: Array<{ action: string; from: string; to: string }> = [];
    const before = {
      status: issue.status,
      priority: issue.priority,
      title: issue.title,
      description: issue.description,
      estimate: issue.estimate,
      dueDate: issue.dueDate?.toISOString() ?? "",
      assignee: issue.assignee?.toString() ?? "",
      labels: issue.labels.map((label) => label.toString()).sort().join(","),
      cycle: issue.cycle?.toString() ?? "",
      project: issue.project?.toString() ?? "",
    };
    const after = {
      status: body.status ?? before.status,
      priority: body.priority ?? before.priority,
      title: body.title ?? before.title,
      description: body.description ?? before.description,
      estimate: body.estimate ?? before.estimate,
      dueDate:
        body.dueDate !== undefined
          ? body.dueDate
            ? new Date(body.dueDate).toISOString()
            : ""
          : before.dueDate,
      assignee: assignee ?? "",
      labels: [...labels].sort().join(","),
      cycle: cycle ?? "",
      project: project ?? "",
    };

    const actions: Record<keyof typeof before, string> = {
      status: "status_changed",
      priority: "priority_changed",
      title: "title_changed",
      description: "title_changed",
      estimate: "estimate_changed",
      dueDate: "due_date_changed",
      assignee: "assignee_changed",
      labels: "label_added",
      cycle: "cycle_changed",
      project: "project_changed",
    };
    for (const key of Object.keys(before) as Array<keyof typeof before>) {
      if (before[key] !== after[key]) {
        changes.push({
          action: actions[key],
          from: before[key].toString(),
          to: after[key].toString(),
        });
      }
    }

    if (moving) {
      const destination = await Team.findById(targetTeamId).select("key").lean();
      if (!destination) return fail("Destination team not found", 404);
      issue.key = await nextIssueKey(targetTeamId, destination.key);
      changes.push({ action: "moved_team", from: oldTeamId, to: targetTeamId });
      issue.team = new Types.ObjectId(targetTeamId);
    }
    issue.status = after.status as typeof issue.status;
    issue.priority = after.priority as typeof issue.priority;
    issue.title = after.title;
    issue.description = after.description;
    issue.estimate = after.estimate;
    issue.dueDate = after.dueDate ? new Date(after.dueDate) : null;
    issue.assignee = assignee ? new Types.ObjectId(assignee) : null;
    issue.labels = labels.map((label) => new Types.ObjectId(label));
    issue.cycle = cycle ? new Types.ObjectId(cycle) : null;
    issue.project = project ? new Types.ObjectId(project) : null;
    await issue.save();

    await logIssueChanges({
      issueId: issue._id.toString(),
      key: issue.key,
      actor: session.userId,
      changes,
      newAssignee: assignee,
    });

    const detail = await getIssueDetail(issue._id.toString());
    return ok({ issue: detail });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, context: Ctx) {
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

    await Promise.all([
      Comment.deleteMany({ issue: id }),
      Activity.deleteMany({ issue: id }),
      Notification.deleteMany({ issue: id }),
    ]);
    await Issue.deleteOne({ _id: id });
    return ok({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
