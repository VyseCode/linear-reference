import { notFound } from "next/navigation";
import { IssueDetailView } from "@/components/IssuesViews";
import { checkTeamAccess } from "@/lib/access";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getActivity, getComments, getCycles, getIssueDetail, getLabels, getProjects, getTeamsForUser } from "@/lib/queries";
import { Team } from "@/models/Team";

export default async function IssuePage(props: PageProps<"/issues/[id]">) {
  const { id } = await props.params;
  const session = await getSession();
  if (!session) return null;
  await connectDB();

  const issue = await getIssueDetail(id);
  if (!issue) notFound();
  const access = await checkTeamAccess(issue.teamId, session.userId);
  if (!access.ok) notFound();

  const [comments, activity, labels, cycles, projects, teams, team] = await Promise.all([
    getComments(id),
    getActivity(id),
    getLabels(issue.teamId),
    getCycles(issue.teamId),
    getProjects({ teamId: issue.teamId }),
    getTeamsForUser(session.userId),
    Team.findById(issue.teamId).select("members.user members.role").populate("members.user", "name avatarColor").lean(),
  ]);

  const members = (team?.members ?? [])
    .map((member) => {
      const user = member.user as unknown as { _id: { toString(): string }; name: string; avatarColor: string } | null;
      return user ? { id: user._id.toString(), name: user.name, avatarColor: user.avatarColor } : null;
    })
    .filter((member): member is { id: string; name: string; avatarColor: string } => member !== null);

  return (
    <IssueDetailView
      issue={issue}
      comments={comments}
      activity={activity}
      members={members}
      labels={labels}
      cycles={cycles}
      projects={projects}
      teams={teams.map((item) => ({ id: item.id, name: item.name }))}
      viewerId={session.userId}
    />
  );
}
