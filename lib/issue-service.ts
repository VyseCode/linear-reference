import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { Cycle } from "@/models/Cycle";
import { Label } from "@/models/Label";
import { Project } from "@/models/Project";
import { Team } from "@/models/Team";
import { recordActivity } from "@/lib/activity";
import { notify } from "@/lib/notifications";

export type IssueRefs = {
  teamId: string;
  assignee?: string | null;
  labels?: string[];
  cycle?: string | null;
  project?: string | null;
};

export async function validateIssueRefs(refs: IssueRefs): Promise<string | null> {
  await connectDB();
  const team = await Team.findById(refs.teamId).select("_id").lean();
  if (!team) return "Team not found";

  if (refs.assignee) {
    const isMember = await Team.exists({
      _id: refs.teamId,
      "members.user": refs.assignee,
    });
    if (!isMember) return "Assignee must be a member of this team";
  }

  if (refs.labels && refs.labels.length > 0) {
    const unique = [...new Set(refs.labels)];
    const count = await Label.countDocuments({
      _id: { $in: unique },
      team: refs.teamId,
    });
    if (count !== unique.length) return "Labels must belong to this team";
  }

  if (refs.cycle) {
    const cycle = await Cycle.findOne({ _id: refs.cycle, team: refs.teamId })
      .select("status")
      .lean();
    if (!cycle) return "Cycle must belong to this team";
    if (cycle.status === "completed") {
      return "Issues cannot be added to a completed cycle";
    }
  }

  if (refs.project) {
    const project = await Project.exists({ _id: refs.project, team: refs.teamId });
    if (!project) return "Project must belong to this team";
  }

  return null;
}

export async function isCycleClosed(cycleId: unknown): Promise<boolean> {
  if (!cycleId || !Types.ObjectId.isValid(String(cycleId))) return false;
  const cycle = await Cycle.findById(cycleId).select("status").lean();
  return cycle?.status === "completed";
}

export async function logIssueCreate(input: {
  issueId: string;
  actor: string;
  key: string;
  assignee: string | null;
}): Promise<void> {
  await recordActivity({
    issue: input.issueId,
    actor: input.actor,
    action: "created",
    to: "backlog",
  });
  if (input.assignee && input.assignee !== input.actor) {
    await notify({
      recipient: input.assignee,
      actor: input.actor,
      issue: input.issueId,
      issueKey: input.key,
      type: "assigned",
    });
  }
}

export async function logIssueChanges(input: {
  issueId: string;
  key: string;
  actor: string;
  changes: Array<{ action: string; from: string; to: string }>;
  newAssignee: string | null;
}): Promise<void> {
  for (const change of input.changes) {
    await recordActivity({
      issue: input.issueId,
      actor: input.actor,
      action: change.action,
      from: change.from,
      to: change.to,
    });
  }
  if (
    input.newAssignee &&
    input.newAssignee !== input.actor &&
    input.changes.some((change) => change.action === "assignee_changed")
  ) {
    await notify({
      recipient: input.newAssignee,
      actor: input.actor,
      issue: input.issueId,
      issueKey: input.key,
      type: "assigned",
    });
  }
}
