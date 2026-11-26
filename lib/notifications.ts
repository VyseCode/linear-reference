import { z } from "zod";
import { Notification } from "@/models/Notification";

const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/, "Invalid identifier");

const notificationInputSchema = z.object({
  recipient: objectId,
  actor: objectId,
  issue: objectId.nullable(),
  issueKey: z.string().max(24),
  type: z.enum([
    "assigned",
    "mentioned",
    "commented",
    "status_changed",
    "created",
  ]),
});

export type NotificationInput = z.infer<typeof notificationInputSchema>;

export interface NotificationAdapter {
  readonly name: string;
  send(input: NotificationInput): Promise<void>;
}

class InAppNotificationAdapter implements NotificationAdapter {
  readonly name = "in-app";

  async send(input: NotificationInput): Promise<void> {
    if (input.recipient === input.actor) return;
    await Notification.create({
      recipient: input.recipient,
      actor: input.actor,
      issue: input.issue,
      issueKey: input.issueKey,
      type: input.type,
    });
  }
}

class ConsoleNotificationAdapter implements NotificationAdapter {
  readonly name = "console";

  async send(input: NotificationInput): Promise<void> {
    console.info(
      `[notification:${input.type}] ${input.actor} -> ${input.recipient} on ${input.issueKey}`,
    );
  }
}

const adapters: Record<string, NotificationAdapter> = {
  "in-app": new InAppNotificationAdapter(),
  console: new ConsoleNotificationAdapter(),
};

export function notificationAdapter(): NotificationAdapter {
  return adapters[process.env.NOTIFICATION_ADAPTER ?? "in-app"] ?? adapters["in-app"];
}

export async function notify(raw: NotificationInput): Promise<void> {
  const input = notificationInputSchema.parse(raw);
  try {
    await notificationAdapter().send(input);
  } catch (error) {
    console.error("[notifications] adapter delivery failed:", error);
  }
}
