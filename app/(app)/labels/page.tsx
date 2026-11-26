import { LabelsView } from "@/components/LabelsViews";
import { PageHeader } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getLabels, getTeamsForUser } from "@/lib/queries";

export const metadata = { title: "Labels — Orbit" };

export default async function LabelsPage(props: PageProps<"/labels">) {
  const search = await props.searchParams;
  const requested = Array.isArray(search.teamId) ? search.teamId[0] : search.teamId;
  const session = await getSession();
  if (!session) return null;
  await connectDB();
  const teams = await getTeamsForUser(session.userId);
  const activeTeamId =
    requested && teams.some((team) => team.id === requested)
      ? requested
      : teams[0]?.id ?? null;
  const labels = activeTeamId ? await getLabels(activeTeamId) : [];

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Labels"
        description="Small, consistent tags that make filters useful across a team."
      />
      <LabelsView
        labels={labels}
        teams={teams}
        activeTeamId={activeTeamId}
        viewerId={session.userId}
      />
    </>
  );
}
