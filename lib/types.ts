import type {
  CycleStatus,
  IssueStatus,
  Priority,
  ProjectStatus,
  TeamRole,
} from "@/lib/constants";

export type UserDTO = {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
};

export type MemberDTO = UserDTO & {
  role: TeamRole;
  joinedAt: string;
};

export type TeamDTO = {
  id: string;
  name: string;
  key: string;
  description: string;
  members: MemberDTO[];
  issueCount: number;
  createdAt: string;
};

export type ProjectDTO = {
  id: string;
  name: string;
  key: string;
  description: string;
  status: ProjectStatus;
  targetDate: string | null;
  teamId: string;
  teamName: string;
  lead: UserDTO | null;
  issueCount: number;
  createdAt: string;
};

export type LabelDTO = {
  id: string;
  name: string;
  color: string;
  teamId: string;
};

export type CycleDTO = {
  id: string;
  name: string;
  teamId: string;
  startDate: string;
  endDate: string;
  status: CycleStatus;
  issueCount: number;
  doneCount: number;
  progress: number;
};

export type IssueDTO = {
  id: string;
  key: string;
  title: string;
  description: string;
  status: IssueStatus;
  priority: Priority;
  assignee: UserDTO | null;
  reporter: UserDTO | null;
  labels: LabelDTO[];
  estimate: number;
  dueDate: string | null;
  cycle: Pick<CycleDTO, "id" | "name" | "status"> | null;
  project: Pick<ProjectDTO, "id" | "name" | "key"> | null;
  teamId: string;
  teamKey: string;
  createdAt: string;
  updatedAt: string;
  commentsCount: number;
};

export type CommentDTO = {
  id: string;
  content: string;
  author: UserDTO | null;
  createdAt: string;
};

export type ActivityDTO = {
  id: string;
  action: string;
  from: string;
  to: string;
  actor: UserDTO | null;
  createdAt: string;
};

export type NotificationDTO = {
  id: string;
  type: string;
  issueId: string | null;
  issueKey: string;
  actor: UserDTO | null;
  read: boolean;
  createdAt: string;
};

export type Paginated<T> = {
  items: T[];
  page: number;
  limit: number;
  total: number;
  pages: number;
};

export type VelocityPoint = {
  cycleId: string;
  cycleName: string;
  completed: number;
  total: number;
};

export type DashboardStats = {
  openIssues: number;
  assignedToMe: number;
  inProgress: number;
  completedThisCycle: number;
  cycleName: string | null;
};
