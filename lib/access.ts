import { Types } from "mongoose";
import type { TeamRole } from "@/lib/constants";
import { connectDB } from "@/lib/db";
import { Team } from "@/models/Team";

export type AccessResult =
  | { ok: true; role: TeamRole }
  | { ok: false; status: 403 | 404; error: string };

export async function checkTeamAccess(
  teamId: string,
  userId: string,
): Promise<AccessResult> {
  if (!Types.ObjectId.isValid(teamId)) {
    return { ok: false, status: 404, error: "Team not found" };
  }
  await connectDB();
  const team = await Team.findById(teamId).select("members").lean();
  if (!team) return { ok: false, status: 404, error: "Team not found" };

  const member = team.members.find((m) => m.user.toString() === userId);
  if (!member) {
    return { ok: false, status: 403, error: "You are not a member of this team" };
  }
  return { ok: true, role: member.role };
}

export async function checkTeamAdmin(
  teamId: string,
  userId: string,
): Promise<AccessResult> {
  const access = await checkTeamAccess(teamId, userId);
  if (!access.ok) return access;
  if (access.role !== "admin") {
    return { ok: false, status: 403, error: "Team admin access required" };
  }
  return access;
}

export async function isTeamMember(
  teamId: string,
  userId: string,
): Promise<boolean> {
  const access = await checkTeamAccess(teamId, userId);
  return access.ok;
}
