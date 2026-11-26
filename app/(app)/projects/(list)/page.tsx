import { ProjectsView } from "@/components/ProjectsViews";
import { PageHeader } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getProjects, getTeamsForUser } from "@/lib/queries";
import { Team } from "@/models/Team";

export const metadata = { title: "Projects — Orbit" };

export default async function ProjectsPage() {
  const session = await getSession();
  if (!session) return null;
  await connectDB();
  const [teams, teamDocs] = await Promise.all([
    getTeamsForUser(session.userId),
    Team.find({ "members.user": session.userId }).select("_id").lean(),
  ]);
  const projects = await getProjects({
    teamIds: teamDocs.map((team) => team._id.toString()),
  });

  return (
    <>
      <PageHeader
        eyebrow="Planning"
        title="Projects"
        description="Longer-running initiatives that several issues roll up into."
      />
      <ProjectsView projects={projects} teams={teams} />
    </>
  );
}
