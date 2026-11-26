import { notFound } from "next/navigation";
import { ProjectDetailView } from "@/components/ProjectsViews";
import { PageHeader } from "@/components/ui";
import { checkTeamAccess } from "@/lib/access";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getProjectDetail, listIssues } from "@/lib/queries";
import { Team } from "@/models/Team";

export default async function ProjectPage(props: PageProps<"/projects/[id]">) {
  const { id } = await props.params;
  const session = await getSession();
  if (!session) return null;
  await connectDB();

  const project = await getProjectDetail(id);
  if (!project) notFound();
  const access = await checkTeamAccess(project.teamId, session.userId);
  if (!access.ok) notFound();

  const [issues, team] = await Promise.all([
    listIssues({ project: id, page: 1, limit: 50 }),
    Team.findById(project.teamId).select("members.user").populate("members.user", "name").lean(),
  ]);
  const members = (team?.members ?? [])
    .map((member) => {
      const user = member.user as unknown as { _id: { toString(): string }; name: string } | null;
      return user ? { id: user._id.toString(), name: user.name } : null;
    })
    .filter((member): member is { id: string; name: string } => member !== null);

  return (
    <>
      <PageHeader
        eyebrow={`Project · ${project.key}`}
        title={project.name}
        description={project.description || "Track the issues moving this initiative forward."}
      />
      <ProjectDetailView project={project} members={members} issues={issues.items} />
    </>
  );
}
