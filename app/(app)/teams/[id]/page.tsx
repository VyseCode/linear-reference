import { notFound } from "next/navigation";
import { TeamDetailView } from "@/components/TeamsViews";
import { PageHeader } from "@/components/ui";
import { checkTeamAccess } from "@/lib/access";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getCycles, getProjects, getTeamDetail } from "@/lib/queries";

export default async function TeamPage(props: PageProps<"/teams/[id]">) {
  const { id } = await props.params;
  const session = await getSession();
  if (!session) return null;
  const access = await checkTeamAccess(id, session.userId);
  if (!access.ok) notFound();
  await connectDB();

  const [team, projects, cycles] = await Promise.all([
    getTeamDetail(id),
    getProjects({ teamId: id }),
    getCycles(id),
  ]);
  if (!team) notFound();

  return (
    <>
      <PageHeader
        eyebrow={`Team · ${team.key}`}
        title={team.name}
        description={team.description || "Manage the people and workstreams for this team."}
      />
      <TeamDetailView
        team={team}
        viewerId={session.userId}
        projects={projects}
        cycles={cycles}
      />
    </>
  );
}
