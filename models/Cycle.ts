import { Schema, model, models, type Model, type Types } from "mongoose";
import { CYCLE_STATUSES, type CycleStatus } from "@/lib/constants";

export interface ICycle {
  _id: Types.ObjectId;
  name: string;
  team: Types.ObjectId;
  startDate: Date;
  endDate: Date;
  status: CycleStatus;
  createdAt: Date;
  updatedAt: Date;
}

const cycleSchema = new Schema<ICycle>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    team: { type: Schema.Types.ObjectId, ref: "Team", required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    status: { type: String, enum: CYCLE_STATUSES, default: "upcoming" },
  },
  { timestamps: true },
);

cycleSchema.index({ team: 1, status: 1 });
cycleSchema.index(
  { team: 1 },
  { unique: true, partialFilterExpression: { status: "active" } },
);

export const Cycle: Model<ICycle> =
  (models.Cycle as Model<ICycle>) || model<ICycle>("Cycle", cycleSchema);
