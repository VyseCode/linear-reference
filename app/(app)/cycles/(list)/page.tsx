import { CyclesView } from "@/components/CyclesViews";
import { PageHeader } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getCycles, getTeamsForUser } from "@/lib/queries";

export const metadata = { title: "Cycles — Orbit" };

export default async function CyclesPage(props: PageProps<"/cycles">) {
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
  const cycles = activeTeamId ? await getCycles(activeTeamId) : [];

  return (
    <>
      <PageHeader
        eyebrow="Planning"
        title="Cycles"
        description="Short, focused windows that keep a team moving in the same direction."
      />
      <CyclesView
        cycles={cycles}
        teams={teams}
        activeTeamId={activeTeamId}
        viewerId={session.userId}
      />
    </>
  );
}
