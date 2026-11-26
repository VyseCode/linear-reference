import { z } from "zod";
import {
  CYCLE_STATUSES,
  ISSUE_STATUSES,
  PRIORITIES,
  PROJECT_STATUSES,
} from "@/lib/constants";

export const objectId = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Invalid identifier");

const optionalId = objectId.nullable().optional();

export const teamCreateSchema = z.object({
  name: z.string().trim().min(2, "Team name is too short").max(80),
  key: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{2,8}$/, "Key must be 2-8 letters or digits"),
  description: z.string().trim().max(500).optional().default(""),
});

export const teamMemberSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  role: z.enum(["admin", "member"]).optional().default("member"),
});

export const projectCreateSchema = z.object({
  teamId: objectId,
  name: z.string().trim().min(2, "Project name is too short").max(120),
  key: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{2,16}$/, "Key must be 2-16 letters, digits, - or _"),
  description: z.string().trim().max(2000).optional().default(""),
  lead: optionalId,
  status: z.enum(PROJECT_STATUSES).optional().default("planned"),
  targetDate: z.string().datetime().nullable().optional().default(null),
});

export const projectUpdateSchema = projectCreateSchema.partial().omit({ teamId: true });

export const labelCreateSchema = z.object({
  teamId: objectId,
  name: z.string().trim().min(1, "Label name is required").max(40),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Color must be a hex value like #5b6ad9"),
});

export const labelUpdateSchema = labelCreateSchema.partial().omit({ teamId: true });

export const cycleCreateSchema = z.object({
  teamId: objectId,
  name: z.string().trim().min(2, "Cycle name is too short").max(80),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  status: z.enum(CYCLE_STATUSES).optional().default("upcoming"),
});

export const cycleUpdateSchema = cycleCreateSchema.partial().omit({ teamId: true });

const issueBase = z.object({
  teamId: objectId,
  title: z.string().trim().min(1, "Title is required").max(200),
  description: z.string().trim().max(10000).optional().default(""),
  status: z.enum(ISSUE_STATUSES).optional().default("backlog"),
  priority: z.enum(PRIORITIES).optional().default("none"),
  assignee: optionalId,
  labels: z.array(objectId).max(20).optional().default([]),
  estimate: z.number().min(0).max(1000).optional().default(0),
  dueDate: z.string().datetime().nullable().optional().default(null),
  cycle: optionalId,
  project: optionalId,
});

export const issueCreateSchema = issueBase;

export const issueUpdateSchema = issueBase.partial();

export const commentSchema = z.object({
  content: z.string().trim().min(1, "Write a comment first").max(5000),
});
