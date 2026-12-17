// Simple view: one plain-language summary per page, for explaining Moneiva to someone new. Synthetic numbers.

export type PageSummary = {
  /** One sentence: what this page is for. */
  purpose: string
  /** A few big numbers that tell the story at a glance. */
  stats?: { n: string; label: string; tone?: "blue" | "amber" | "red" | "green" }[]
  /** What happens here, in order, in plain words. */
  points: string[]
  /** What The full page adds, so people know what's tucked away. */
  deep: string
}

const S: Record<string, PageSummary> = {
  "/": {
    purpose: "What got done, whether your goals are being met, and what's ready to run on its own.",
    stats: [
      { n: "8", label: "things need you", tone: "amber" },
      { n: "2 of 4", label: "goals on track", tone: "green" },
      { n: "1", label: "job ready to move up", tone: "blue" },
    ],
    points: [
      "Needs you: everything waiting for a person, in one place.",
      "Your goals: the targets your team set, on track or behind.",
      "Ready for Autopilot: situations and workflows climb the same steps, and your team decides when each one moves up.",
      "What got done: results, with the agent or workflow that did it.",
    ],
    deep: "The full page adds every agent's numbers.",
  },
  "/inbox": {
    purpose: "The only place work waits for a person: replies to approve, calls to return, and new situations to name.",
    stats: [
      { n: "4", label: "replies to approve", tone: "amber" },
      { n: "1", label: "call to return", tone: "amber" },
      { n: "3", label: "new situations to name", tone: "blue" },
    ],
    points: ["Open an item and approve it, fix it or send it back.", "A fix can become a rule, so it never asks again.", "Oldest items are first."],
    deep: "The full page shows the full thread, the steps it took, and every field it found.",
  },
  "/activity": {
    purpose: "Everything that happened: every email, text and call, what the Operator or an agent did, and how it ended.",
    stats: [
      { n: "12", label: "things handled this week", tone: "blue" },
      { n: "2", label: "need someone", tone: "amber" },
      { n: "1", label: "couldn't finish", tone: "red" },
    ],
    points: ["Open any row to read the conversation and each step taken.", "Filter by agent, channel, status or situation.", "Nothing is hidden. If it happened, it's here."],
    deep: "The full page adds the filter bar and search.",
  },
  "/operator": {
    purpose: "The Operator is the brain. It learns how your team works from email, texts and calls, then does that work for you.",
    stats: [
      { n: "19", label: "situations it knows", tone: "blue" },
      { n: "48", label: "facts from your documents and email", tone: "blue" },
      { n: "2", label: "learning agents feeding it", tone: "green" },
    ],
    points: [
      "1. Learn: it reads your past email and documents.",
      "2. Shadow: it watches live work and predicts what your team will do.",
      "3. Review: it does the work and a person approves it.",
      "4. Autopilot: it does the work on its own.",
    ],
    deep: "The full page shows each learning agent and where every situation stands.",
  },
  "/training": {
    purpose: "Where the Operator learns. Connect inboxes, upload documents, then check what it learned.",
    stats: [
      { n: "3", label: "inboxes connected", tone: "blue" },
      { n: "4", label: "documents read", tone: "blue" },
      { n: "4", label: "things to check first", tone: "amber" },
    ],
    points: ["Add an inbox or upload a document with the buttons below.", "It reads them and lists what it learned.", "Your team says right or not right. Every answer makes it better."],
    deep: "The full page opens the thread-by-thread check of what it learned.",
  },
  "/playbook": {
    purpose: "How your team handles each situation, told as a short story: the question, the steps, the result.",
    stats: [
      { n: "3", label: "in Learn", tone: "blue" },
      { n: "11", label: "in Shadow", tone: "blue" },
      { n: "5", label: "in Review", tone: "amber" },
    ],
    points: ["Each card below is one situation and the latest example of it.", "Your team moves a situation up a step when it's ready.", "Rules always win over what it learned."],
    deep: "The full page shows each situation's progress, its rules, and everything the Operator knows.",
  },
  "/agents": {
    purpose: "Task agents follow a script, like calling a carrier for an ETA. They don't learn; they do the same job every time.",
    stats: [
      { n: "3", label: "task agents", tone: "blue" },
      { n: "5", label: "calls today", tone: "green" },
      { n: "1", label: "stopped", tone: "red" },
    ],
    points: ["Each agent has one job and a script.", "Workflows decide when they run.", "If one stops, Home and this page tell you why."],
    deep: "The full page shows the full list, filters and each agent's setup.",
  },
  "/workflows": {
    purpose: "Workflows decide when work happens and in what order, like 'when a damage report arrives, call the site, then tell claims'.",
    stats: [
      { n: "7", label: "live workflows", tone: "green" },
      { n: "1", label: "couldn't finish today", tone: "red" },
    ],
    points: [
      "Each one starts on something: a new email, a file, or a time of day.",
      "A bigger job is one workflow with parts, like Grouping BOLs: each part has its own schedule, and you turn them all on in order with one click.",
      "Open one to see its canvas.",
    ],
    deep: "The full page shows triggers, agents used and the last run for each.",
  },
  "/workflows/damage-report": {
    purpose: "When a customer reports damage, a shortage or an overage, this checks it with the delivery site and gets it to the right people.",
    points: [
      "1. A damage report arrives by email.",
      "2. The Operator reads it and finds the PRO and the site.",
      "3. OS&D check calls phones the site to confirm.",
      "4. If there's a problem, claims approves and the customer is told. If not, the customer is told it arrived fine.",
    ],
    deep: "The full page shows the canvas, every run and the settings.",
  },
  "/workflows/osd-phone-check": {
    purpose: "For each shipment in the OS&D file, it finds a working phone number and keeps trying until someone answers.",
    stats: [
      { n: "35", label: "steps", tone: "blue" },
      { n: "42", label: "rows in the last run", tone: "green" },
    ],
    points: [
      "1. Checks the driver's and dispatcher's phone numbers.",
      "2. Calls whoever has a good number, up to 3 tries.",
      "3. Sends a text if nobody picks up.",
      "4. Updates the shipment with what it learned.",
    ],
    deep: "The full page shows every branch on the canvas, runs and values.",
  },
  "/connections": {
    purpose: "The systems Moneiva uses, like your email, phone lines and Acme, and which agents use each one.",
    points: ["Each connection says what it's for.", "If one breaks, the agents that use it are listed.", "Your admin adds or removes them."],
    deep: "The full page shows every connection's details.",
  },
  "/users": {
    purpose: "Who on your team uses Moneiva and what each person can do.",
    points: ["Admins change setup.", "Team members approve work and train the Operator.", "Viewers can look but not change."],
    deep: "The full page shows each person's role and last sign-in.",
  },
  "/settings": {
    purpose: "Account-wide settings: business hours, sign-off, notifications.",
    points: ["Most teams set these once.", "Changes apply right away."],
    deep: "The full page shows every setting.",
  },
  "/trends": {
    purpose: "How things are trending: time saved, calls answered, ETAs collected.",
    points: ["Each chart names the agent it comes from.", "Pin a chart to Home to see it every day."],
    deep: "The full page shows every chart and lets you add your own.",
  },
}

export function summaryFor(path: string): PageSummary | null {
  if (S[path]) return S[path]
  if (path.startsWith("/workflows/")) return S["/workflows"]
  if (path.startsWith("/agents/op") || path.startsWith("/agents/phone")) return S["/operator"]
  if (path.startsWith("/agents/")) return S["/agents"]
  return null
}
