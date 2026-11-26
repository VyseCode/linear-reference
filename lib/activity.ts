import { Activity } from "@/models/Activity";

export type ActivityInput = {
  issue: string;
  actor: string;
  action: string;
  from?: string;
  to?: string;
};

export async function recordActivity(input: ActivityInput): Promise<void> {
  await Activity.create({
    issue: input.issue,
    actor: input.actor,
    action: input.action,
    from: input.from ?? "",
    to: input.to ?? "",
  });
}
