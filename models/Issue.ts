import { Schema, model, models, type Model, type Types } from "mongoose";
import {
  ISSUE_STATUSES,
  PRIORITIES,
  type IssueStatus,
  type Priority,
} from "@/lib/constants";

export interface IIssue {
  _id: Types.ObjectId;
  key: string;
  title: string;
  description: string;
  status: IssueStatus;
  priority: Priority;
  team: Types.ObjectId;
  assignee: Types.ObjectId | null;
  reporter: Types.ObjectId | null;
  labels: Types.ObjectId[];
  estimate: number;
  dueDate: Date | null;
  cycle: Types.ObjectId | null;
  project: Types.ObjectId | null;
  commentsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const issueSchema = new Schema<IIssue>(
  {
    key: { type: String, required: true, unique: true, uppercase: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, default: "", maxlength: 10000 },
    status: { type: String, enum: ISSUE_STATUSES, default: "backlog" },
    priority: { type: String, enum: PRIORITIES, default: "none" },
    team: { type: Schema.Types.ObjectId, ref: "Team", required: true },
    assignee: { type: Schema.Types.ObjectId, ref: "User", default: null },
    reporter: { type: Schema.Types.ObjectId, ref: "User", default: null },
    labels: { type: [Schema.Types.ObjectId], ref: "Label", default: [] },
    estimate: { type: Number, default: 0, min: 0, max: 1000 },
    dueDate: { type: Date, default: null },
    cycle: { type: Schema.Types.ObjectId, ref: "Cycle", default: null },
    project: { type: Schema.Types.ObjectId, ref: "Project", default: null },
    commentsCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

issueSchema.index({ team: 1, status: 1 });
issueSchema.index({ team: 1, assignee: 1 });
issueSchema.index({ team: 1, cycle: 1 });
issueSchema.index({ team: 1, priority: 1 });
issueSchema.index({ project: 1 });
issueSchema.index({ title: "text", description: "text", key: "text" });

export const Issue: Model<IIssue> =
  (models.Issue as Model<IIssue>) || model<IIssue>("Issue", issueSchema);
