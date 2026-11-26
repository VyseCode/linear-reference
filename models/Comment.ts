import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IComment {
  _id: Types.ObjectId;
  issue: Types.ObjectId;
  author: Types.ObjectId;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

const commentSchema = new Schema<IComment>(
  {
    issue: { type: Schema.Types.ObjectId, ref: "Issue", required: true },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true, trim: true, maxlength: 5000 },
  },
  { timestamps: true },
);

commentSchema.index({ issue: 1, createdAt: 1 });

export const Comment: Model<IComment> =
  (models.Comment as Model<IComment>) ||
  model<IComment>("Comment", commentSchema);
