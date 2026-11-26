import type { Types } from "mongoose";
import type {
  CycleStatus,
  IssueStatus,
  Priority,
  ProjectStatus,
  TeamRole,
} from "@/lib/constants";
import type {
  ActivityDTO,
  CommentDTO,
  CycleDTO,
  IssueDTO,
  LabelDTO,
  MemberDTO,
  NotificationDTO,
  ProjectDTO,
  TeamDTO,
  UserDTO,
} from "@/lib/types";

export type LeanUser = {
  _id: Types.ObjectId;
  name: string;
  email: string;
  avatarColor: string;
};

export type LeanLabel = {
  _id: Types.ObjectId;
  name: string;
  color: string;
  team: Types.ObjectId;
};

export type LeanTeam = {
  _id: Types.ObjectId;
  name: string;
  key: string;
  description: string;
  createdAt: Date;
  members: Array<{
    _id: Types.ObjectId;
    user: LeanUser;
    role: TeamRole;
    joinedAt: Date;
  }>;
};

export type LeanProject = {
  _id: Types.ObjectId;
  name: string;
  key: string;
  description: string;
  status: ProjectStatus;
  targetDate: Date | null;
  team: LeanTeam | Types.ObjectId;
  lead: LeanUser | Types.ObjectId | null;
  createdAt: Date;
};

export type LeanCycle = {
  _id: Types.ObjectId;
  name: string;
  startDate: Date;
  endDate: Date;
  status: CycleStatus;
  team: Types.ObjectId;
};

export type LeanIssue = {
  _id: Types.ObjectId;
  key: string;
  title: string;
  description: string;
  status: IssueStatus;
  priority: Priority;
  estimate: number;
  dueDate: Date | null;
  commentsCount: number;
  createdAt: Date;
  updatedAt: Date;
  team: LeanTeam | Types.ObjectId;
  assignee: LeanUser | null;
  reporter: LeanUser | null;
  labels: LeanLabel[];
  cycle: LeanCycle | null;
  project: LeanProject | null;
};

export type LeanNotification = {
  _id: Types.ObjectId;
  type: string;
  issueKey: string;
  read: boolean;
  createdAt: Date;
  actor: LeanUser | null;
  issue: Types.ObjectId | null;
};

export function toUserDTO(user: LeanUser | null | undefined): UserDTO | null {
  if (!user) return null;
  return {
    id: user._id.toString(),
    name: user.name ?? "Unknown member",
    email: user.email ?? "",
    avatarColor: user.avatarColor ?? "#5b6ad9",
  };
}

export function toTeamDTO(team: LeanTeam, issueCount: number): TeamDTO {
  return {
    id: team._id.toString(),
    name: team.name,
    key: team.key,
    description: team.description ?? "",
    createdAt: team.createdAt.toISOString(),
    issueCount,
    members: (team.members ?? [])
      .map((member) => {
        const user = toUserDTO(member.user);
        if (!user) return null;
        return {
          ...user,
          role: member.role,
          joinedAt: new Date(member.joinedAt).toISOString(),
        } satisfies MemberDTO;
      })
      .filter((member): member is MemberDTO => member !== null),
  };
}

export function toLabelDTO(label: LeanLabel): LabelDTO {
  return {
    id: label._id.toString(),
    name: label.name,
    color: label.color,
    teamId: label.team.toString(),
  };
}

function isPopulatedTeam(team: LeanTeam | Types.ObjectId): team is LeanTeam {
  return typeof team === "object" && team !== null && "name" in team;
}

export function toProjectDTO(project: LeanProject, issueCount: number): ProjectDTO {
  const teamId = isPopulatedTeam(project.team)
    ? project.team._id.toString()
    : project.team.toString();
  const teamName = isPopulatedTeam(project.team) ? project.team.name : "";
  const lead =
    project.lead && "name" in project.lead ? toUserDTO(project.lead) : null;
  return {
    id: project._id.toString(),
    name: project.name,
    key: project.key,
    description: project.description ?? "",
    status: project.status,
    targetDate: project.targetDate ? project.targetDate.toISOString() : null,
    teamId,
    teamName,
    lead,
    issueCount,
    createdAt: project.createdAt.toISOString(),
  };
}

export function toCycleDTO(
  cycle: LeanCycle,
  counts: { total: number; done: number },
): CycleDTO {
  const progress = counts.total === 0 ? 0 : Math.round((counts.done / counts.total) * 100);
  return {
    id: cycle._id.toString(),
    name: cycle.name,
    teamId: cycle.team.toString(),
    startDate: cycle.startDate.toISOString(),
    endDate: cycle.endDate.toISOString(),
    status: cycle.status,
    issueCount: counts.total,
    doneCount: counts.done,
    progress,
  };
}

export function toIssueDTO(issue: LeanIssue): IssueDTO {
  const teamId = isPopulatedTeam(issue.team)
    ? issue.team._id.toString()
    : issue.team.toString();
  const teamKey = isPopulatedTeam(issue.team) ? issue.team.key : "";
  return {
    id: issue._id.toString(),
    key: issue.key,
    title: issue.title,
    description: issue.description ?? "",
    status: issue.status,
    priority: issue.priority,
    assignee: toUserDTO(issue.assignee),
    reporter: toUserDTO(issue.reporter),
    labels: (issue.labels ?? []).map(toLabelDTO),
    estimate: issue.estimate ?? 0,
    dueDate: issue.dueDate ? issue.dueDate.toISOString() : null,
    cycle: issue.cycle
      ? {
          id: issue.cycle._id.toString(),
          name: issue.cycle.name,
          status: issue.cycle.status,
        }
      : null,
    project: issue.project
      ? {
          id: issue.project._id.toString(),
          name: issue.project.name,
          key: issue.project.key,
        }
      : null,
    teamId,
    teamKey,
    createdAt: issue.createdAt.toISOString(),
    updatedAt: issue.updatedAt.toISOString(),
    commentsCount: issue.commentsCount ?? 0,
  };
}

export function toCommentDTO(comment: {
  _id: Types.ObjectId;
  content: string;
  author: LeanUser | null;
  createdAt: Date;
}): CommentDTO {
  return {
    id: comment._id.toString(),
    content: comment.content,
    author: toUserDTO(comment.author),
    createdAt: comment.createdAt.toISOString(),
  };
}

export function toActivityDTO(activity: {
  _id: Types.ObjectId;
  action: string;
  from: string;
  to: string;
  actor: LeanUser | null;
  createdAt: Date;
}): ActivityDTO {
  return {
    id: activity._id.toString(),
    action: activity.action,
    from: activity.from ?? "",
    to: activity.to ?? "",
    actor: toUserDTO(activity.actor),
    createdAt: activity.createdAt.toISOString(),
  };
}

export function toNotificationDTO(notification: {
  _id: Types.ObjectId;
  type: string;
  issueKey: string;
  read: boolean;
  createdAt: Date;
  actor: LeanUser | null;
  issue: Types.ObjectId | null;
}): NotificationDTO {
  return {
    id: notification._id.toString(),
    type: notification.type,
    issueId: notification.issue ? notification.issue.toString() : null,
    issueKey: notification.issueKey,
    actor: toUserDTO(notification.actor),
    read: notification.read,
    createdAt: notification.createdAt.toISOString(),
  };
}
