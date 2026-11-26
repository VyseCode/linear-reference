import { notFound } from "next/navigation";
import { IssueForm, type TeamFormData } from "@/components/IssuesViews";
import { PageHeader } from "@/components/ui";
import { checkTeamAccess } from "@/lib/access";
import { getSession } from "@/lib/auth";
import { ISSUE_STATUSES, type IssueStatus } from "@/lib/constants";
import { connectDB } from "@/lib/db";
import { getCycles, getLabels, getProjects, getTeamsForUser } from "@/lib/queries";
import { Team } from "@/models/Team";

export const metadata = { title: "New issue — Orbit" };

export default async function NewIssuePage(props: PageProps<"/issues/new">) {
  const search = await props.searchParams;
  const rawStatus = Array.isArray(search.status) ? search.status[0] : search.status;
  const initialStatus = ISSUE_STATUSES.includes(rawStatus as IssueStatus)
    ? (rawStatus as IssueStatus)
    : undefined;

  const session = await getSession();
  if (!session) return null;
  await connectDB();
  const teams = await getTeamsForUser(session.userId);
  if (teams.length === 0) {
    return (
      <>
        <PageHeader eyebrow="Tracking" title="New issue" description="Create your first team before adding issues." />
        <IssueForm teams={[]} initialStatus={initialStatus} />
      </>
    );
  }

  const teamDocs = await Promise.all(
    teams.map((team) => Team.findById(team.id).select("members.user members.role").populate("members.user", "name").lean()),
  );

  const teamFormData: TeamFormData[] = await Promise.all(
    teams.map(async (team, index) => {
      const access = await checkTeamAccess(team.id, session.userId);
      if (!access.ok) return null;
      const [labels, cycles, projects] = await Promise.all([
        getLabels(team.id),
        getCycles(team.id),
        getProjects({ teamId: team.id }),
      ]);
      const members = (teamDocs[index]?.members ?? [])
        .map((member) => {
          const user = member.user as unknown as { _id: { toString(): string }; name: string } | null;
          return user ? { id: user._id.toString(), name: user.name } : null;
        })
        .filter((member): member is { id: string; name: string } => member !== null);
      return {
        id: team.id,
        name: team.name,
        key: team.key,
        members,
        labels,
        cycles,
        projects,
      };
    }),
  ).then((items) => items.filter((item): item is TeamFormData => item !== null));

  if (teamFormData.length === 0) notFound();

  return (
    <>
      <PageHeader eyebrow="Tracking" title="New issue" description="Capture the work now, refine the details as it moves." />
      <IssueForm teams={teamFormData} initialStatus={initialStatus} />
    </>
  );
}
