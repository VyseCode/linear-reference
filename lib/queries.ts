import { Types, type PipelineStage } from "mongoose";
import {
  BOARD_STATUSES,
  ISSUE_STATUSES,
  PRIORITIES,
  type IssueStatus,
} from "@/lib/constants";
import { connectDB } from "@/lib/db";
import { Activity } from "@/models/Activity";
import { Comment } from "@/models/Comment";
import { Cycle } from "@/models/Cycle";
import { Issue } from "@/models/Issue";
import { Label } from "@/models/Label";
import { Notification } from "@/models/Notification";
import { Project } from "@/models/Project";
import { Team } from "@/models/Team";
import {
  toActivityDTO,
  toCommentDTO,
  toCycleDTO,
  toIssueDTO,
  toLabelDTO,
  toNotificationDTO,
  toProjectDTO,
  toTeamDTO,
  toUserDTO,
  type LeanCycle,
  type LeanIssue,
  type LeanNotification,
  type LeanProject,
  type LeanTeam,
  type LeanUser,
} from "@/lib/serialize";
import type {
  ActivityDTO,
  CommentDTO,
  CycleDTO,
  DashboardStats,
  IssueDTO,
  LabelDTO,
  NotificationDTO,
  Paginated,
  ProjectDTO,
  TeamDTO,
  VelocityPoint,
} from "@/lib/types";

const USER_FIELDS = "name email avatarColor";

type IssueQuery = {
  teamId?: string;
  teamIds?: string[];
  status?: string[];
  priority?: string[];
  assignee?: string;
  label?: string;
  cycle?: string;
  project?: string;
  q?: string;
  sort?: string;
  order?: string;
  page?: number;
  limit?: number;
  viewerId?: string;
};

function objectIdOrNull(value: string | undefined): Types.ObjectId | null {
  return value && Types.ObjectId.isValid(value) ? new Types.ObjectId(value) : null;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function emptyPage<T>(page: number, limit: number): Paginated<T> {
  return { items: [], page, limit, total: 0, pages: 0 };
}

const POPULATE = [
  { path: "team", select: "name key" },
  { path: "assignee", select: USER_FIELDS },
  { path: "reporter", select: USER_FIELDS },
  { path: "labels", select: "name color team" },
  { path: "cycle", select: "name status startDate endDate team" },
  { path: "project", select: "name key team" },
];

async function issueFilter(query: IssueQuery): Promise<Record<string, unknown>> {
  const filter: Record<string, unknown> = {};
  const teamId = objectIdOrNull(query.teamId);
  if (teamId) filter.team = teamId;
  if (query.teamIds?.length) {
    filter.team = { $in: query.teamIds.map((id) => new Types.ObjectId(id)) };
  }

  const statuses = (query.status ?? []).filter((s) =>
    (ISSUE_STATUSES as readonly string[]).includes(s),
  );
  if (statuses.length) filter.status = { $in: statuses };

  const priorities = (query.priority ?? []).filter((p) =>
    (PRIORITIES as readonly string[]).includes(p),
  );
  if (priorities.length) filter.priority = { $in: priorities };

  if (query.assignee === "unassigned") {
    filter.assignee = null;
  } else if (query.assignee === "me") {
    const id = objectIdOrNull(query.viewerId);
    if (id) filter.assignee = id;
  } else {
    const id = objectIdOrNull(query.assignee);
    if (id) filter.assignee = id;
  }

  const labelId = objectIdOrNull(query.label);
  if (labelId) filter.labels = labelId;

  if (query.cycle === "active") {
    const active = await Cycle.findOne({
      ...(teamId ? { team: teamId } : {}),
      status: "active",
    })
      .select("_id")
      .lean();
    if (!active) filter._id = { $in: [] };
    else filter.cycle = active._id;
  } else {
    const cycleId = objectIdOrNull(query.cycle);
    if (cycleId) filter.cycle = cycleId;
  }

  const projectId = objectIdOrNull(query.project);
  if (projectId) filter.project = projectId;

  const term = query.q?.trim();
  if (term) {
    const regex = new RegExp(escapeRegex(term), "i");
    filter.$or = [{ title: regex }, { key: regex }, { description: regex }];
  }
  return filter;
}

export async function listIssues(
  query: IssueQuery,
): Promise<Paginated<IssueDTO>> {
  await connectDB();
  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(Math.max(1, query.limit ?? 20), 100);
  const filter = await issueFilter(query);
  const total = await Issue.countDocuments(filter);
  if (total === 0) return emptyPage(page, limit);

  const sortField =
    query.sort === "priority"
      ? "_priorityRank"
      : query.sort === "updated"
        ? "updatedAt"
        : query.sort === "due"
          ? "dueDate"
          : query.sort === "title"
            ? "title"
            : query.sort === "status"
              ? "status"
              : "createdAt";
  const direction = query.order === "asc" ? 1 : -1;
  const pipeline: PipelineStage[] = [];
  if (sortField === "_priorityRank") {
    pipeline.push({
      $addFields: { _priorityRank: { $indexOfArray: [PRIORITIES, "$priority"] } },
    });
  }
  pipeline.push({ $match: filter });
  pipeline.push({ $sort: { [sortField]: direction, _id: -1 } });
  pipeline.push({ $skip: (page - 1) * limit });
  pipeline.push({ $limit: limit });

  const docs = await Issue.aggregate(pipeline);
  await Issue.populate(docs, POPULATE);
  return {
    items: (docs as unknown as LeanIssue[]).map(toIssueDTO),
    page,
    limit,
    total,
    pages: Math.ceil(total / limit),
  };
}

export async function getIssueDetail(id: string): Promise<IssueDTO | null> {
  if (!Types.ObjectId.isValid(id)) return null;
  await connectDB();
  const doc = await Issue.findById(id).populate(POPULATE).lean();
  return doc ? toIssueDTO(doc as unknown as LeanIssue) : null;
}

export async function getBoard(
  teamId: string,
  filters: IssueQuery,
): Promise<Record<IssueStatus, IssueDTO[]>> {
  const result = await listIssues({
    ...filters,
    teamId,
    page: 1,
    limit: 200,
    sort: filters.sort ?? "priority",
    order: filters.order ?? "desc",
  });
  const board = {} as Record<IssueStatus, IssueDTO[]>;
  for (const status of BOARD_STATUSES) board[status] = [];
  for (const issue of result.items) {
    if (issue.status in board) board[issue.status].push(issue);
  }
  return board;
}

export async function getTeamsForUser(userId: string): Promise<TeamDTO[]> {
  await connectDB();
  const docs = (await Team.find({ "members.user": userId })
    .sort({ createdAt: -1 })
    .populate("members.user", USER_FIELDS)
    .lean()) as unknown as LeanTeam[];
  const counts = await Issue.aggregate([
    { $match: { team: { $in: docs.map((d) => d._id) } } },
    { $group: { _id: "$team", count: { $sum: 1 } } },
  ]);
  const byTeam = new Map(counts.map((c) => [c._id.toString(), c.count as number]));
  return docs.map((doc) => toTeamDTO(doc, byTeam.get(doc._id.toString()) ?? 0));
}

export async function getTeamDetail(teamId: string): Promise<TeamDTO | null> {
  await connectDB();
  const doc = (await Team.findById(teamId).lean()) as unknown as LeanTeam | null;
  if (!doc) return null;
  const populated = (await Team.findById(teamId)
    .populate("members.user", USER_FIELDS)
    .lean()) as unknown as LeanTeam;
  const count = await Issue.countDocuments({ team: teamId });
  return toTeamDTO(populated ?? doc, count);
}

export async function getProjects(filters: {
  teamId?: string;
  teamIds?: string[];
  status?: string;
}): Promise<ProjectDTO[]> {
  await connectDB();
  const filter: Record<string, unknown> = {};
  if (filters.teamId && Types.ObjectId.isValid(filters.teamId)) {
    filter.team = new Types.ObjectId(filters.teamId);
  } else if (filters.teamIds?.length) {
    filter.team = { $in: filters.teamIds.map((id) => new Types.ObjectId(id)) };
  }
  if (filters.status) filter.status = filters.status;
  const docs = (await Project.find(filter)
    .sort({ createdAt: -1 })
    .populate("team", "name key")
    .populate("lead", USER_FIELDS)
    .lean()) as unknown as LeanProject[];
  const counts = await Issue.aggregate([
    { $match: { project: { $in: docs.map((d) => d._id) } } },
    { $group: { _id: "$project", count: { $sum: 1 } } },
  ]);
  const byProject = new Map(counts.map((c) => [c._id.toString(), c.count as number]));
  return docs.map((doc) =>
    toProjectDTO(doc, byProject.get(doc._id.toString()) ?? 0),
  );
}

export async function getProjectDetail(id: string): Promise<ProjectDTO | null> {
  if (!Types.ObjectId.isValid(id)) return null;
  await connectDB();
  const doc = (await Project.findById(id)
    .populate("team", "name key")
    .populate("lead", USER_FIELDS)
    .lean()) as unknown as LeanProject | null;
  if (!doc) return null;
  const count = await Issue.countDocuments({ project: id });
  return toProjectDTO(doc, count);
}

export async function getLabels(teamId: string): Promise<LabelDTO[]> {
  await connectDB();
  const docs = await Label.find({ team: teamId }).sort({ name: 1 }).lean();
  return docs.map((doc) =>
    toLabelDTO(doc as unknown as { _id: Types.ObjectId; name: string; color: string; team: Types.ObjectId }),
  );
}

export async function getCycles(teamId: string): Promise<CycleDTO[]> {
  await connectDB();
  const docs = (await Cycle.find({ team: teamId })
    .sort({ startDate: -1 })
    .lean()) as unknown as LeanCycle[];
  const counts = await Issue.aggregate([
    { $match: { cycle: { $in: docs.map((d) => d._id) } } },
    {
      $group: {
        _id: "$cycle",
        total: { $sum: 1 },
        done: { $sum: { $cond: [{ $eq: ["$status", "done"] }, 1, 0] } },
      },
    },
  ]);
  const byCycle = new Map(
    counts.map((c) => [c._id.toString(), { total: c.total as number, done: c.done as number }]),
  );
  return docs.map((doc) =>
    toCycleDTO(doc, byCycle.get(doc._id.toString()) ?? { total: 0, done: 0 }),
  );
}

export async function getCycleDetail(id: string): Promise<{
  cycle: CycleDTO;
  issues: IssueDTO[];
} | null> {
  if (!Types.ObjectId.isValid(id)) return null;
  await connectDB();
  const doc = (await Cycle.findById(id).lean()) as unknown as LeanCycle | null;
  if (!doc) return null;
  const [total, done] = await Promise.all([
    Issue.countDocuments({ cycle: id }),
    Issue.countDocuments({ cycle: id, status: "done" }),
  ]);
  const issues = await listIssues({ cycle: id, page: 1, limit: 100 });
  return { cycle: toCycleDTO(doc, { total, done }), issues: issues.items };
}

export async function getComments(issueId: string): Promise<CommentDTO[]> {
  await connectDB();
  const docs = (await Comment.find({ issue: issueId })
    .sort({ createdAt: 1 })
    .limit(200)
    .populate("author", USER_FIELDS)
    .lean()) as unknown as Array<{
    _id: Types.ObjectId;
    content: string;
    author: LeanUser | null;
    createdAt: Date;
  }>;
  return docs.map(toCommentDTO);
}

export async function getActivity(issueId: string): Promise<ActivityDTO[]> {
  await connectDB();
  const docs = (await Activity.find({ issue: issueId })
    .sort({ createdAt: -1 })
    .limit(200)
    .populate("actor", USER_FIELDS)
    .lean()) as unknown as Array<{
    _id: Types.ObjectId;
    action: string;
    from: string;
    to: string;
    actor: LeanUser | null;
    createdAt: Date;
  }>;
  return docs.map(toActivityDTO);
}

export async function getNotifications(userId: string): Promise<NotificationDTO[]> {
  await connectDB();
  const docs = (await Notification.find({ recipient: userId })
    .sort({ createdAt: -1 })
    .limit(50)
    .populate("actor", USER_FIELDS)
    .lean()) as unknown as LeanNotification[];
  return docs.map(toNotificationDTO);
}

export async function getMyIssues(
  userId: string,
  filters: { status?: string; limit?: number },
): Promise<IssueDTO[]> {
  await connectDB();
  const teams = await Team.find({ "members.user": userId }).select("_id").lean();
  if (!teams.length) return [];
  const result = await listIssues({
    teamIds: teams.map((team) => team._id.toString()),
    assignee: "me",
    viewerId: userId,
    status: filters.status ? [filters.status] : undefined,
    page: 1,
    limit: Math.min(filters.limit ?? 20, 50),
    sort: "updated",
  });
  return result.items;
}

export async function getVelocity(teamId: string): Promise<VelocityPoint[]> {
  await connectDB();
  const cycles = (await Cycle.find({ team: teamId })
    .sort({ startDate: 1 })
    .limit(12)
    .lean()) as unknown as LeanCycle[];
  const data = await Issue.aggregate([
    { $match: { cycle: { $in: cycles.map((c) => c._id) } } },
    {
      $group: {
        _id: "$cycle",
        total: { $sum: 1 },
        completed: { $sum: { $cond: [{ $eq: ["$status", "done"] }, 1, 0] } },
      },
    },
  ]);
  const byCycle = new Map(
    data.map((d) => [
      d._id.toString(),
      { total: d.total as number, completed: d.completed as number },
    ]),
  );
  return cycles.map((cycle) => ({
    cycleId: cycle._id.toString(),
    cycleName: cycle.name,
    total: byCycle.get(cycle._id.toString())?.total ?? 0,
    completed: byCycle.get(cycle._id.toString())?.completed ?? 0,
  }));
}

export async function getStats(
  teamId: string,
  userId: string,
): Promise<DashboardStats> {
  await connectDB();
  const [openIssues, assignedToMe, inProgress, activeCycle] = await Promise.all([
    Issue.countDocuments({ team: teamId, status: { $nin: ["done", "canceled"] } }),
    Issue.countDocuments({
      team: teamId,
      assignee: new Types.ObjectId(userId),
      status: { $nin: ["done", "canceled"] },
    }),
    Issue.countDocuments({ team: teamId, status: "in_progress" }),
    Cycle.findOne({ team: teamId, status: "active" }).select("name _id").lean(),
  ]);
  const completedThisCycle = activeCycle
    ? await Issue.countDocuments({ cycle: activeCycle._id, status: "done" })
    : 0;
  return {
    openIssues,
    assignedToMe,
    inProgress,
    completedThisCycle,
    cycleName: activeCycle?.name ?? null,
  };
}

export async function nextIssueKey(teamId: string, teamKey: string): Promise<string> {
  await connectDB();
  const { Counter } = await import("@/models/Counter");
  const counter = await Counter.findOneAndUpdate(
    { _id: `issue:${teamKey}` },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" },
  ).lean();
  return `${teamKey}-${counter?.seq ?? 1}`;
}

export async function teamUserMap(teamId: string): Promise<Map<string, string>> {
  const team = (await Team.findById(teamId)
    .select("members")
    .populate("members.user", USER_FIELDS)
    .lean()) as unknown as LeanTeam | null;
  const users = team?.members.map((m) => toUserDTO(m.user)).filter(Boolean) ?? [];
  return new Map(
    users
      .filter((user): user is NonNullable<typeof user> => user !== null)
      .map((user) => [user.id, user.name]),
  );
}

export { toUserDTO };
