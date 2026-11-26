import { Schema, model, models, type Model, type Types } from "mongoose";
import { TEAM_ROLES, type TeamRole } from "@/lib/constants";

export interface ITeamMember {
  _id?: Types.ObjectId;
  user: Types.ObjectId;
  role: TeamRole;
  joinedAt: Date;
}

export interface ITeam {
  _id: Types.ObjectId;
  name: string;
  key: string;
  description: string;
  members: ITeamMember[];
  createdAt: Date;
  updatedAt: Date;
}

const memberSchema = new Schema<ITeamMember>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: TEAM_ROLES, default: "member" },
    joinedAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const teamSchema = new Schema<ITeam>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    key: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      match: /^[A-Z0-9]{2,8}$/,
    },
    description: { type: String, default: "", maxlength: 500 },
    members: { type: [memberSchema], default: [] },
  },
  { timestamps: true },
);

teamSchema.index({ "members.user": 1 });

export const Team: Model<ITeam> =
  (models.Team as Model<ITeam>) || model<ITeam>("Team", teamSchema);
