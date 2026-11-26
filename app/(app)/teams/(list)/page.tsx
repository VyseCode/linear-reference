import { TeamsView } from "@/components/TeamsViews";
import { PageHeader } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getTeamsForUser } from "@/lib/queries";

export const metadata = { title: "Teams — Orbit" };

export default async function TeamsPage() {
  const session = await getSession();
  if (!session) return null;
  await connectDB();
  const teams = await getTeamsForUser(session.userId);

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Teams"
        description="Group people, projects and cycles around a shared body of work."
      />
      <TeamsView teams={teams} />
    </>
  );
}
