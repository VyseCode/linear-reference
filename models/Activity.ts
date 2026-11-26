import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IActivity {
  _id: Types.ObjectId;
  issue: Types.ObjectId;
  actor: Types.ObjectId;
  action: string;
  from: string;
  to: string;
  createdAt: Date;
}

const activitySchema = new Schema<IActivity>(
  {
    issue: { type: Schema.Types.ObjectId, ref: "Issue", required: true },
    actor: { type: Schema.Types.ObjectId, ref: "User", required: true },
    action: { type: String, required: true, maxlength: 60 },
    from: { type: String, default: "" },
    to: { type: String, default: "" },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

activitySchema.index({ issue: 1, createdAt: -1 });

export const Activity: Model<IActivity> =
  (models.Activity as Model<IActivity>) ||
  model<IActivity>("Activity", activitySchema);
