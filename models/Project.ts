import { Schema, model, models, type Model, type Types } from "mongoose";
import { PROJECT_STATUSES, type ProjectStatus } from "@/lib/constants";

export interface IProject {
  _id: Types.ObjectId;
  name: string;
  key: string;
  team: Types.ObjectId;
  lead: Types.ObjectId | null;
  description: string;
  status: ProjectStatus;
  targetDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new Schema<IProject>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    key: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      match: /^[A-Z0-9_-]{2,16}$/,
    },
    team: { type: Schema.Types.ObjectId, ref: "Team", required: true },
    lead: { type: Schema.Types.ObjectId, ref: "User", default: null },
    description: { type: String, default: "", maxlength: 2000 },
    status: { type: String, enum: PROJECT_STATUSES, default: "planned" },
    targetDate: { type: Date, default: null },
  },
  { timestamps: true },
);

projectSchema.index({ team: 1, key: 1 }, { unique: true });
projectSchema.index({ team: 1, status: 1 });

export const Project: Model<IProject> =
  (models.Project as Model<IProject>) ||
  model<IProject>("Project", projectSchema);
