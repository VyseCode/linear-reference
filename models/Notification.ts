import { Schema, model, models, type Model, type Types } from "mongoose";

export interface INotification {
  _id: Types.ObjectId;
  recipient: Types.ObjectId;
  actor: Types.ObjectId;
  issue: Types.ObjectId | null;
  issueKey: string;
  type: string;
  read: boolean;
  createdAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    recipient: { type: Schema.Types.ObjectId, ref: "User", required: true },
    actor: { type: Schema.Types.ObjectId, ref: "User", required: true },
    issue: { type: Schema.Types.ObjectId, ref: "Issue", default: null },
    issueKey: { type: String, default: "" },
    type: { type: String, required: true, maxlength: 60 },
    read: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

notificationSchema.index({ recipient: 1, read: 1, createdAt: -1 });

export const Notification: Model<INotification> =
  (models.Notification as Model<INotification>) ||
  model<INotification>("Notification", notificationSchema);
