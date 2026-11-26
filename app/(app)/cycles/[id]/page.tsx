import { notFound } from "next/navigation";
import { CycleDetailView } from "@/components/CyclesViews";
import { PageHeader } from "@/components/ui";
import { checkTeamAccess } from "@/lib/access";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getCycleDetail } from "@/lib/queries";
import { Team } from "@/models/Team";

export default async function CyclePage(props: PageProps<"/cycles/[id]">) {
  const { id } = await props.params;
  const session = await getSession();
  if (!session) return null;
  await connectDB();

  const detail = await getCycleDetail(id);
  if (!detail) notFound();
  const access = await checkTeamAccess(detail.cycle.teamId, session.userId);
  if (!access.ok) notFound();

  const team = await Team.findById(detail.cycle.teamId)
    .select("members.user members.role")
    .populate("members.user", "name")
    .lean();
  const isAdmin = team?.members.some(
    (member) =>
      member.user &&
      (member.user as unknown as { _id: { toString(): string } })._id.toString() === session.userId &&
      member.role === "admin",
  ) ?? false;

  return (
    <>
      <PageHeader
        eyebrow="Planning"
        title={detail.cycle.name}
        description="A snapshot of what the team committed to and what shipped."
      />
      <CycleDetailView
        cycle={detail.cycle}
        issues={detail.issues}
        isAdmin={isAdmin}
      />
    </>
  );
}
