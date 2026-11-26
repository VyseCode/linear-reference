import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/linear_ref";
const DB_NAME = new URL(URI).pathname.slice(1).split("?")[0] || "linear_ref";
if (DB_NAME !== "linear_ref") {
  throw new Error(`Refusing to seed database "${DB_NAME}" — expected "linear_ref"`);
}

const { Schema } = mongoose;
const userSchema = new Schema(
  {
    name: String,
    email: { type: String, unique: true, lowercase: true },
    password: String,
    avatarColor: String,
  },
  { timestamps: true },
);
const teamSchema = new Schema(
  {
    name: String,
    key: { type: String, unique: true },
    description: String,
    members: [
      {
        user: { type: Schema.Types.ObjectId, ref: "User" },
        role: String,
        joinedAt: Date,
      },
    ],
  },
  { timestamps: true },
);
const projectSchema = new Schema(
  {
    name: String,
    key: String,
    team: Schema.Types.ObjectId,
    lead: Schema.Types.ObjectId,
    description: String,
    status: String,
    targetDate: Date,
  },
  { timestamps: true },
);
projectSchema.index({ team: 1, key: 1 }, { unique: true });

const labelSchema = new Schema(
  { name: String, color: String, team: Schema.Types.ObjectId },
  { timestamps: true },
);
labelSchema.index(
  { team: 1, name: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } },
);

const cycleSchema = new Schema(
  {
    name: String,
    team: Schema.Types.ObjectId,
    startDate: Date,
    endDate: Date,
    status: String,
  },
  { timestamps: true },
);
cycleSchema.index(
  { team: 1 },
  { unique: true, partialFilterExpression: { status: "active" } },
);

const issueSchema = new Schema(
  {
    key: { type: String, unique: true },
    title: String,
    description: String,
    status: String,
    priority: String,
    team: Schema.Types.ObjectId,
    assignee: Schema.Types.ObjectId,
    reporter: Schema.Types.ObjectId,
    labels: [Schema.Types.ObjectId],
    estimate: Number,
    dueDate: Date,
    cycle: Schema.Types.ObjectId,
    project: Schema.Types.ObjectId,
    commentsCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);
issueSchema.index({ team: 1, status: 1 });
issueSchema.index({ team: 1, assignee: 1 });
issueSchema.index({ team: 1, cycle: 1 });
issueSchema.index({ title: "text", description: "text", key: "text" });

const commentSchema = new Schema(
  { issue: Schema.Types.ObjectId, author: Schema.Types.ObjectId, content: String },
  { timestamps: true },
);
const activitySchema = new Schema(
  {
    issue: Schema.Types.ObjectId,
    actor: Schema.Types.ObjectId,
    action: String,
    from: String,
    to: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
const notificationSchema = new Schema(
  {
    recipient: Schema.Types.ObjectId,
    actor: Schema.Types.ObjectId,
    issue: Schema.Types.ObjectId,
    issueKey: String,
    type: String,
    read: Boolean,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
const counterSchema = new Schema({ _id: String, seq: Number });

const User = mongoose.model("User", userSchema);
const Team = mongoose.model("Team", teamSchema);
const Project = mongoose.model("Project", projectSchema);
const Label = mongoose.model("Label", labelSchema);
const Cycle = mongoose.model("Cycle", cycleSchema);
const Issue = mongoose.model("Issue", issueSchema);
const Comment = mongoose.model("Comment", commentSchema);
const Activity = mongoose.model("Activity", activitySchema);
const Notification = mongoose.model("Notification", notificationSchema);
const Counter = mongoose.model("Counter", counterSchema);

const people = [
  { key: "avery", name: "Avery Chen", email: "avery@orbit.dev", avatarColor: "#5b6ad9" },
  { key: "marcus", name: "Marcus Rivera", email: "marcus@orbit.dev", avatarColor: "#b4553f" },
  { key: "priya", name: "Priya Nair", email: "priya@orbit.dev", avatarColor: "#2f7d63" },
  { key: "daniel", name: "Daniel Okafor", email: "daniel@orbit.dev", avatarColor: "#8a5ab8" },
  { key: "sofia", name: "Sofia Lindqvist", email: "sofia@orbit.dev", avatarColor: "#a4702c" },
  { key: "mei", name: "Mei Tanaka", email: "mei@orbit.dev", avatarColor: "#376b9e" },
];

const daysFromNow = (days) => {
  const date = new Date();
  date.setUTCHours(12, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
};

async function main() {
  await mongoose.connect(URI);
  const models = [
    User,
    Team,
    Project,
    Label,
    Cycle,
    Issue,
    Comment,
    Activity,
    Notification,
    Counter,
  ];
  await Promise.all(models.map((model) => model.createIndexes()));
  await Promise.all(models.map((model) => model.deleteMany({})));

  const password = await bcrypt.hash("password123", 12);
  const users = await User.create(
    people.map((person) => ({
      name: person.name,
      email: person.email,
      password,
      avatarColor: person.avatarColor,
    })),
  );
  const u = Object.fromEntries(
    people.map((person, index) => [person.key, users[index]._id]),
  );

  const teams = await Team.create([
    {
      name: "Engineering",
      key: "ENG",
      description: "Product engineering, platform reliability and delivery.",
      members: [
        { user: u.avery, role: "admin", joinedAt: daysFromNow(-420) },
        { user: u.marcus, role: "admin", joinedAt: daysFromNow(400) },
        { user: u.priya, role: "member", joinedAt: daysFromNow(-300) },
        { user: u.daniel, role: "member", joinedAt: daysFromNow(-210) },
      ],
    },
    {
      name: "Design System",
      key: "DSGN",
      description: "Design language, accessibility and component library.",
      members: [
        { user: u.sofia, role: "admin", joinedAt: daysFromNow(-360) },
        { user: u.mei, role: "member", joinedAt: daysFromNow(-260) },
        { user: u.priya, role: "member", joinedAt: daysFromNow(-150) },
      ],
    },
  ]);
  const engTeam = teams[0]._id;
  const dsgnTeam = teams[1]._id;

  const labels = await Label.create([
    { name: "Bug", color: "#d4564a", team: engTeam },
    { name: "Feature", color: "#5b6ad9", team: engTeam },
    { name: "Improvement", color: "#2f7d63", team: engTeam },
    { name: "Docs", color: "#8a5ab8", team: engTeam },
    { name: "Performance", color: "#a4702c", team: engTeam },
    { name: "Design", color: "#5b6ad9", team: dsgnTeam },
    { name: "Accessibility", color: "#2f7d63", team: dsgnTeam },
  ]);
  const label = Object.fromEntries(labels.map((item) => [item.name, item._id]));

  const projects = await Project.create([
    {
      name: "Checkout Revamp",
      key: "CHECKOUT",
      team: engTeam,
      lead: u.avery,
      description: "Rebuild the checkout flow for reliability and speed.",
      status: "active",
      targetDate: daysFromNow(60),
    },
    {
      name: "Platform Reliability",
      key: "PLATFORM",
      team: engTeam,
      lead: u.marcus,
      description: "Reduce latency, remove flakiness and harden the API.",
      status: "active",
      targetDate: daysFromNow(90),
    },
    {
      name: "Orbit Design System",
      key: "ORBITDS",
      team: dsgnTeam,
      lead: u.sofia,
      description: "A single accessible language for every Orbit surface.",
      status: "active",
      targetDate: daysFromNow(45),
    },
  ]);
  const [checkout, platform, orbitDs] = projects.map((item) => item._id);

  const cycles = await Cycle.create([
    {
      name: "Cycle 20",
      team: engTeam,
      startDate: daysFromNow(-42),
      endDate: daysFromNow(-15),
      status: "completed",
    },
    {
      name: "Cycle 21",
      team: engTeam,
      startDate: daysFromNow(-14),
      endDate: daysFromNow(13),
      status: "active",
    },
    {
      name: "Cycle 22",
      team: engTeam,
      startDate: daysFromNow(14),
      endDate: daysFromNow(41),
      status: "upcoming",
    },
    {
      name: "Cycle 8",
      team: dsgnTeam,
      startDate: daysFromNow(-7),
      endDate: daysFromNow(20),
      status: "active",
    },
  ]);
  const [cycle20, cycle21, cycle22, dsgnCycle] = cycles.map((item) => item._id);

  const issues = await Issue.create([
    {
      key: "ENG-1",
      title: "Checkout page drops cart on slow networks",
      description:
        "Customers on flaky mobile connections lose their cart when the checkout summary request times out. We should retry idempotently and keep a local copy until the server confirms.",
      status: "in_progress",
      priority: "urgent",
      team: engTeam,
      assignee: u.priya,
      reporter: u.avery,
      labels: [label.Bug, label.Performance],
      estimate: 5,
      dueDate: daysFromNow(6),
      cycle: cycle21,
      project: checkout,
    },
    {
      key: "ENG-2",
      title: "Add Apple Pay support to checkout",
      description:
        "Add Apple Pay as a payment method alongside cards. The payment adapter already supports tokenized wallets; this needs UI plus a small adapter extension.",
      status: "todo",
      priority: "high",
      team: engTeam,
      assignee: u.avery,
      reporter: u.sofia,
      labels: [label.Feature],
      estimate: 8,
      dueDate: daysFromNow(24),
      cycle: cycle21,
      project: checkout,
    },
    {
      key: "ENG-3",
      title: "Reduce API p95 latency below 200ms",
      description:
        "The issue list endpoint sits at 380ms p95 in production. Add projections, verify indexes and remove the extra round trip for label lookups.",
      status: "in_review",
      priority: "high",
      team: engTeam,
      assignee: u.marcus,
      reporter: u.avery,
      labels: [label.Performance],
      estimate: 3,
      dueDate: daysFromNow(9),
      cycle: cycle21,
      project: platform,
    },
    {
      key: "ENG-4",
      title: "Flaky signup test on CI",
      description:
        "The signup integration test intermittently fails because the mail adapter is awaited after the response. Make the assertion event-driven.",
      status: "backlog",
      priority: "medium",
      team: engTeam,
      assignee: null,
      reporter: u.daniel,
      labels: [label.Bug],
      estimate: 2,
      dueDate: null,
      cycle: null,
      project: null,
    },
    {
      key: "ENG-5",
      title: "Document the deployment runbook",
      description:
        "Write a runbook covering rollback, migrations, feature flags and the on-call escalation path so a new engineer can ship safely.",
      status: "todo",
      priority: "low",
      team: engTeam,
      assignee: u.daniel,
      reporter: u.marcus,
      labels: [label.Docs],
      estimate: 1,
      dueDate: daysFromNow(18),
      cycle: null,
      project: null,
    },
    {
      key: "ENG-6",
      title: "Payment retry returns 500 on timeout",
      description:
        "A timeout from the payment provider surfaces as a 500 to the client. Return a retryable 202 and record the attempt in activity.",
      status: "done",
      priority: "urgent",
      team: engTeam,
      assignee: u.priya,
      reporter: u.avery,
      labels: [label.Bug],
      estimate: 3,
      dueDate: daysFromNow(-3),
      cycle: cycle21,
      project: checkout,
    },
    {
      key: "ENG-7",
      title: "Migrate session store to Redis",
      description:
        "Move sessions out of the application process so restarts do not sign everyone out. Migration completed behind a feature flag.",
      status: "done",
      priority: "medium",
      team: engTeam,
      assignee: u.marcus,
      reporter: u.daniel,
      labels: [label.Improvement],
      estimate: 5,
      dueDate: daysFromNow(-20),
      cycle: cycle20,
      project: platform,
    },
    {
      key: "ENG-8",
      title: "Audit N+1 queries in issue list",
      description:
        "Profiling shows one query per label per issue. Replace with a single populate and confirm the query count in staging.",
      status: "in_progress",
      priority: "high",
      team: engTeam,
      assignee: u.daniel,
      reporter: u.marcus,
      labels: [label.Performance],
      estimate: 3,
      dueDate: daysFromNow(11),
      cycle: cycle21,
      project: platform,
    },
    {
      key: "ENG-9",
      title: "Billing webhook duplicates invoices",
      description:
        "Retried webhook deliveries create duplicate invoice rows. Add an idempotency key unique index on the provider event id.",
      status: "todo",
      priority: "high",
      team: engTeam,
      assignee: u.avery,
      reporter: u.priya,
      labels: [label.Bug],
      estimate: 5,
      dueDate: daysFromNow(30),
      cycle: cycle21,
      project: checkout,
    },
    {
      key: "ENG-10",
      title: "Legacy auth tokens never expire",
      description:
        "Tokens issued before the jose migration have no expiry. Reject them and force a fresh sign-in for affected accounts.",
      status: "todo",
      priority: "urgent",
      team: engTeam,
      assignee: u.marcus,
      reporter: u.avery,
      labels: [label.Bug],
      estimate: 2,
      dueDate: daysFromNow(-10),
      cycle: cycle20,
      project: null,
    },
    {
      key: "ENG-11",
      title: "Empty state illustration for inbox",
      description:
        "Give the empty inbox a calm, purposeful state with a short explanation and a direct path to creating the first issue.",
      status: "backlog",
      priority: "low",
      team: engTeam,
      assignee: null,
      reporter: u.sofia,
      labels: [label.Feature],
      estimate: 1,
      dueDate: null,
      cycle: null,
      project: null,
    },
    {
      key: "ENG-12",
      title: "Rate limit the public API",
      description:
        "Add a bounded token bucket per API key with clear 429 responses and retry-after headers.",
      status: "in_review",
      priority: "medium",
      team: engTeam,
      assignee: u.daniel,
      reporter: u.marcus,
      labels: [label.Improvement],
      estimate: 3,
      dueDate: daysFromNow(14),
      cycle: cycle21,
      project: platform,
    },
    {
      key: "ENG-13",
      title: "Evaluate the next Node LTS runtime",
      description:
        "Compare the current runtime with the upcoming LTS for build speed and native module compatibility. No delivery date yet.",
      status: "backlog",
      priority: "none",
      team: engTeam,
      assignee: null,
      reporter: u.marcus,
      labels: [],
      estimate: 0,
      dueDate: null,
      cycle: cycle22,
      project: null,
    },
    {
      key: "DSGN-1",
      title: "Define spacing scale for the 4px grid",
      description:
        "Publish a spacing token scale with semantic names so product surfaces stop using ad-hoc margins.",
      status: "in_progress",
      priority: "medium",
      team: dsgnTeam,
      assignee: u.mei,
      reporter: u.sofia,
      labels: [label.Design],
      estimate: 2,
      dueDate: daysFromNow(8),
      cycle: dsgnCycle,
      project: orbitDs,
    },
    {
      key: "DSGN-2",
      title: "Accessible focus rings across components",
      description:
        "Every interactive component needs a visible, high-contrast focus ring that survives keyboard navigation.",
      status: "todo",
      priority: "high",
      team: dsgnTeam,
      assignee: u.sofia,
      reporter: u.mei,
      labels: [label.Accessibility],
      estimate: 3,
      dueDate: daysFromNow(13),
      cycle: dsgnCycle,
      project: orbitDs,
    },
    {
      key: "DSGN-3",
      title: "Refresh empty-state copy",
      description:
        "Replace placeholder text with short, useful guidance on every empty surface in the app.",
      status: "done",
      priority: "low",
      team: dsgnTeam,
      assignee: u.mei,
      reporter: u.sofia,
      labels: [label.Design],
      estimate: 1,
      dueDate: daysFromNow(-2),
      cycle: dsgnCycle,
      project: orbitDs,
    },
    {
      key: "DSGN-4",
      title: "Icon set consistency audit",
      description:
        "Audit stroke weight and corner radius across the icon set, then publish the corrected library.",
      status: "backlog",
      priority: "low",
      team: dsgnTeam,
      assignee: null,
      reporter: u.mei,
      labels: [label.Design],
      estimate: 2,
      dueDate: null,
      cycle: null,
      project: null,
    },
    {
      key: "DSGN-5",
      title: "Color contrast fails on secondary buttons",
      description:
        "Secondary buttons sit at 3.1:1 contrast. Move to the darker neutral token and re-check all disabled states.",
      status: "in_review",
      priority: "high",
      team: dsgnTeam,
      assignee: u.priya,
      reporter: u.sofia,
      labels: [label.Bug, label.Accessibility],
      estimate: 2,
      dueDate: daysFromNow(5),
      cycle: dsgnCycle,
      project: orbitDs,
    },
  ]);
  const issue = Object.fromEntries(issues.map((item) => [item.key, item._id]));

  await Comment.create([
    {
      issue: issue["ENG-1"],
      author: u.marcus,
      content: "I can reproduce this on a throttled 3G profile. The retry should reuse the cart id.",
    },
    {
      issue: issue["ENG-1"],
      author: u.priya,
      content: "Confirmed. I am keeping a local snapshot until the server acknowledges the cart.",
    },
    {
      issue: issue["ENG-6"],
      author: u.avery,
      content: "Shipped behind the checkout flag. Watching the error rate today.",
    },
    {
      issue: issue["DSGN-5"],
      author: u.mei,
      content: "The darker neutral reads much better. Approved from the design side.",
    },
  ]);
  await Issue.updateOne({ _id: issue["ENG-1"] }, { $set: { commentsCount: 2 } });
  await Issue.updateOne({ _id: issue["ENG-6"] }, { $set: { commentsCount: 1 } });
  await Issue.updateOne({ _id: issue["DSGN-5"] }, { $set: { commentsCount: 1 } });

  await Activity.create([
    { issue: issue["ENG-1"], actor: u.avery, action: "created", to: "backlog" },
    { issue: issue["ENG-1"], actor: u.priya, action: "status_changed", from: "backlog", to: "todo" },
    { issue: issue["ENG-1"], actor: u.priya, action: "status_changed", from: "todo", to: "in_progress" },
    { issue: issue["ENG-6"], actor: u.priya, action: "status_changed", from: "in_progress", to: "done" },
    { issue: issue["ENG-3"], actor: u.marcus, action: "priority_changed", from: "medium", to: "high" },
    { issue: issue["DSGN-1"], actor: u.mei, action: "status_changed", from: "todo", to: "in_progress" },
  ]);

  await Notification.create([
    { recipient: u.priya, actor: u.avery, issue: issue["ENG-1"], issueKey: "ENG-1", type: "assigned", read: false },
    { recipient: u.avery, actor: u.marcus, issue: issue["ENG-1"], issueKey: "ENG-1", type: "commented", read: false },
    { recipient: u.mei, actor: u.sofia, issue: issue["DSGN-2"], issueKey: "DSGN-2", type: "assigned", read: true },
  ]);

  await Counter.create([
    { _id: "issue:ENG", seq: issues.filter((item) => item.team.equals(engTeam)).length },
    { _id: "issue:DSGN", seq: issues.filter((item) => item.team.equals(dsgnTeam)).length },
  ]);

  console.log(
    `Seeded ${users.length} users, ${teams.length} teams, ${projects.length} projects, ` +
      `${labels.length} labels, ${cycles.length} cycles, ${issues.length} issues, ` +
      `4 comments, 6 activities, 3 notifications.`,
  );
  console.log("Demo login: avery@orbit.dev / password123");
  await mongoose.disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
