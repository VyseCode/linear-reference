import { NotificationsView } from "@/components/NotificationsView";
import { PageHeader } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { getNotifications } from "@/lib/queries";

export const metadata = { title: "Notifications — Orbit" };

export default async function NotificationsPage() {
  const session = await getSession();
  if (!session) return null;
  const notifications = await getNotifications(session.userId);

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Notifications"
        description="Updates from the work you are involved in."
      />
      <NotificationsView notifications={notifications} />
    </>
  );
}
