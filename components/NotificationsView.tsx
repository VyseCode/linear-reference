"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icons";
import { Avatar, EmptyState, formatDate } from "@/components/ui";
import { request } from "@/lib/client";
import type { NotificationDTO } from "@/lib/types";

const verb: Record<string, string> = {
  assigned: "assigned you an issue",
  commented: "commented on an issue",
  mentioned: "mentioned you",
  status_changed: "changed an issue status",
  created: "created an issue",
};

export function NotificationsView({ notifications }: { notifications: NotificationDTO[] }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  async function markRead(id: string) {
    setBusy(id);
    setError("");
    try {
      await request(`/api/notifications/${id}/read`, { method: "POST" });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update notification");
    } finally {
      setBusy("");
    }
  }

  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <h2 className="text-[14px] font-semibold">Inbox</h2>
        <span className="tabular text-[11px] text-muted">
          {notifications.filter((item) => !item.read).length} unread
        </span>
      </div>
      {error && <p role="alert" className="mx-5 mt-3 rounded-md bg-accent-soft px-3 py-2 text-[12px] text-[#9c3b1a]">{error}</p>}
      {notifications.length === 0 ? (
        <div className="px-5 py-10">
          <EmptyState
            icon="bell"
            title="Your inbox is clear"
            description="You will see updates here when teammates assign issues to you or comment on your work."
          />
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {notifications.map((item) => (
            <li key={item.id} className={`flex items-center gap-3 px-5 py-3 ${item.read ? "" : "bg-accent-soft/25"}`}>
              <Avatar user={item.actor} size={30} />
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] text-ink">
                  <strong className="font-semibold">{item.actor?.name ?? "Someone"}</strong>{" "}
                  {verb[item.type] ?? item.type}
                  {item.issueId && (
                    <>
                      {" · "}
                      <Link href={`/issues/${item.issueId}`} className="font-key text-accent hover:underline">{item.issueKey}</Link>
                    </>
                  )}
                </span>
                <span className="text-[10px] text-muted">{formatDate(item.createdAt)}</span>
              </span>
              {!item.read && (
                <button
                  type="button"
                  onClick={() => markRead(item.id)}
                  disabled={busy === item.id}
                  className="btn btn-secondary h-8"
                >
                  <Icon name="check" className="h-3.5 w-3.5" /> Mark read
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
