import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { Types } from "mongoose";
import { AppShell } from "@/components/AppShell";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getTeamsForUser } from "@/lib/queries";
import { User } from "@/models/User";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session || !Types.ObjectId.isValid(session.userId)) redirect("/login");

  await connectDB();
  const user = await User.findById(session.userId).lean();
  if (!user) redirect("/login");

  const teams = await getTeamsForUser(session.userId);

  return (
    <AppShell
      user={{
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        avatarColor: user.avatarColor,
      }}
      teams={teams.map((team) => ({ id: team.id, name: team.name, key: team.key }))}
    >
      {children}
    </AppShell>
  );
}
