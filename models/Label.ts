import { Schema, model, models, type Model, type Types } from "mongoose";

export interface ILabel {
  _id: Types.ObjectId;
  name: string;
  color: string;
  team: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const labelSchema = new Schema<ILabel>(
  {
    name: { type: String, required: true, trim: true, maxlength: 40 },
    color: {
      type: String,
      required: true,
      match: /^#[0-9a-fA-F]{6}$/,
      default: "#5b6ad9",
    },
    team: { type: Schema.Types.ObjectId, ref: "Team", required: true },
  },
  { timestamps: true },
);

labelSchema.index(
  { team: 1, name: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } },
);

export const Label: Model<ILabel> =
  (models.Label as Model<ILabel>) || model<ILabel>("Label", labelSchema);
