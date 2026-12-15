// Solutions: several workflows that work together as one job, managed as one. Synthetic.
// Based on client feedback: "Grouping BOLs" needs 5 workflows; an email classifier calls a different workflow per type.

export type Start =
  | { kind: "schedule"; text: string }
  | { kind: "event"; text: string }
  | { kind: "called"; by: string; text: string }

export type Part = {
  id: string
  n: number
  name: string
  does: string
  start: Start
  /** Workflows this one starts, and how often. */
  calls?: { id: string; how: string }[]
  /** Passes its results to another part on its next run (no direct call). */
  feeds?: { id: string; what: string }
  agents: string[]
  last: string
  /** For fan-out: the kind of email that sends work here. */
  branch?: string
  href?: string
}

export type Solution = {
  id: string
  name: string
  desc: string
  status: "live" | "off"
  replaces?: { name: string; status: "live" | "off"; note: string }
  parts: Part[]
  /** The parts with a schedule, in the order they must be turned on. */
  turnOnOrder: string[]
  today: { n: string; label: string }[]
  runs: { when: string; story: string; result: "Done" | "Waiting" | "Couldn't finish" }[]
}

export const SOLUTIONS: Solution[] = [
  {
    id: "grouping-bols",
    name: "Grouping BOLs",
    desc: "Groups new loads into one email per carrier, then follows up on each thread until the BOL comes back.",
    status: "off",
    replaces: { name: "BOL request emails (old)", status: "live", note: "Sends one email per load. Turn it off before this goes live." },
    parts: [
      {
        id: "save-loads",
        n: 1,
        name: "Save loads",
        does: "Pulls new loads from Acme and saves them for grouping",
        start: { kind: "schedule", text: "Every 15 minutes" },
        feeds: { id: "group-loads", what: "new loads" },
        agents: [],
        last: "Not running yet",
      },
      {
        id: "group-loads",
        n: 2,
        name: "Group new loads by carrier",
        does: "Puts the saved loads into one group per carrier",
        start: { kind: "schedule", text: "Every hour" },
        calls: [{ id: "first-email", how: "once per carrier" }],
        agents: [],
        last: "Not running yet",
      },
      {
        id: "first-email",
        n: 3,
        name: "First email to one carrier",
        does: "Emails the carrier once, listing every load that needs a BOL",
        start: { kind: "called", by: "group-loads", text: "Called by 2" },
        feeds: { id: "group-threads", what: "open email threads" },
        agents: ["Email and texts"],
        last: "Not running yet",
      },
      {
        id: "group-threads",
        n: 4,
        name: "Group threads waiting for a BOL",
        does: "Finds carrier threads that still owe a BOL",
        start: { kind: "schedule", text: "Every 2 hours" },
        calls: [{ id: "check-thread", how: "once per thread" }],
        agents: [],
        last: "Not running yet",
      },
      {
        id: "check-thread",
        n: 5,
        name: "Check one thread",
        does: "Reads the carrier's reply, saves any BOLs, and follows up on the rest",
        start: { kind: "called", by: "group-threads", text: "Called by 4" },
        agents: ["Email and texts", "Carrier check calls"],
        last: "Not running yet",
      },
    ],
    turnOnOrder: ["save-loads", "group-loads", "group-threads"],
    today: [
      { n: "0", label: "loads grouped today" },
      { n: "1 email", label: "per carrier instead of 1 per load" },
      { n: "3", label: "schedules to turn on, in order" },
    ],
    runs: [
      { when: "Test run, Dec 14, 10:05 AM", story: "2 grouped 31 loads for 6 carriers, then called 3 six times. 6 emails sent to test inbox.", result: "Done" },
      { when: "Test run, Dec 14, 12:00 PM", story: "4 found 6 threads waiting for a BOL, then called 5 six times. 4 BOLs saved, 2 follow-ups sent.", result: "Done" },
      { when: "Test run, Dec 14, 2:00 PM", story: "4 found 2 threads. 5 couldn't read one attachment and sent it to Inbox.", result: "Waiting" },
    ],
  },
  {
    id: "email-classification",
    name: "Email classification",
    desc: "Reads each new email, decides what kind it is, and hands it to the workflow for that kind.",
    status: "live",
    parts: [
      {
        id: "classify",
        n: 1,
        name: "Classify new email",
        does: "The Operator reads the email and picks its kind",
        start: { kind: "event", text: "New email to service@example.test" },
        calls: [
          { id: "rate", how: "Rate request" },
          { id: "pod", how: "Proof of delivery" },
          { id: "damage", how: "Damage report" },
          { id: "pickup", how: "Pickup request" },
          { id: "billing", how: "Invoice question" },
          { id: "other", how: "Anything else" },
        ],
        agents: ["Email and texts"],
        last: "2 min ago",
      },
      { id: "rate", n: 2, name: "Send rate quote", does: "Looks up the lane and replies with a quote", start: { kind: "called", by: "classify", text: "Called by 1" }, agents: ["Email and texts"], last: "14 min ago", branch: "Rate request" },
      { id: "pod", n: 3, name: "Send proof of delivery", does: "Finds the signed POD in Acme and sends it", start: { kind: "called", by: "classify", text: "Called by 1" }, agents: ["Email and texts"], last: "31 min ago", branch: "Proof of delivery" },
      { id: "damage", n: 4, name: "Damage report follow-up", does: "Calls the site, then tells claims or the customer", start: { kind: "called", by: "classify", text: "Called by 1" }, agents: ["Email and texts", "OS&D check calls"], last: "Couldn't finish, 7:10 AM", branch: "Damage report", href: "/workflows/damage-report" },
      { id: "pickup", n: 5, name: "Book a pickup", does: "Books the pickup in Acme and sends the number", start: { kind: "called", by: "classify", text: "Called by 1" }, agents: ["Email and texts"], last: "1 hour ago", branch: "Pickup request" },
      { id: "billing", n: 6, name: "Route to billing", does: "Forwards invoice questions to the billing team", start: { kind: "called", by: "classify", text: "Called by 1" }, agents: [], last: "3 hours ago", branch: "Invoice question" },
      { id: "other", n: 7, name: "Send to Inbox", does: "Anything it can't place waits for a person", start: { kind: "called", by: "classify", text: "Called by 1" }, agents: [], last: "25 min ago", branch: "Anything else" },
    ],
    turnOnOrder: ["classify"],
    today: [
      { n: "41", label: "emails classified today" },
      { n: "6", label: "workflows it hands work to" },
      { n: "1", label: "couldn't finish (Damage report)" },
    ],
    runs: [
      { when: "Today, 10:42 AM", story: "1 read a rate request from Bluefin Supply and called 2. Quote sent.", result: "Done" },
      { when: "Today, 10:20 AM", story: "1 read a pickup request from Litware and called 5. Pickup 88290 booked.", result: "Done" },
      { when: "Today, 7:10 AM", story: "1 read a damage report and called 4. OS&D check calls couldn't place the call.", result: "Couldn't finish" },
    ],
  },
]

export const solutionById = (id: string) => SOLUTIONS.find((s) => s.id === id)

/** Every agent that takes part in a solution. */
export const agentsIn = (s: Solution) => [...new Set(s.parts.flatMap((p) => p.agents))]

/** Solutions and parts an agent works in, for the agent's "Where it works" tab. */
export const whereAgentWorks = (agentName: string) =>
  SOLUTIONS.map((s) => ({ solution: s, parts: s.parts.filter((p) => p.agents.includes(agentName)) })).filter((x) => x.parts.length)

export const activityForAgent = (agent: string, situation?: string) =>
  `/activity?agent=${encodeURIComponent(agent)}${situation ? `&type=${encodeURIComponent(situation)}` : ""}`

/** Recipes: ready-made solutions. Picking one builds every workflow, already wired together. */
export type Recipe = { id: string; name: string; does: string; workflows: string[]; agents: string[]; builds?: string; popular?: boolean }
export const RECIPES: Recipe[] = [
  {
    id: "bols",
    name: "Group BOLs by carrier",
    does: "One email per carrier for every load that needs a BOL, then follow-ups until each BOL comes back.",
    workflows: ["Save loads", "Group new loads by carrier", "First email to one carrier", "Group threads waiting for a BOL", "Check one thread"],
    agents: ["Email and texts", "Carrier check calls"],
    builds: "grouping-bols",
    popular: true,
  },
  {
    id: "classify",
    name: "Sort email by kind",
    does: "Reads each new email and hands it to the right workflow for its kind.",
    workflows: ["Classify new email", "One workflow per kind of email"],
    agents: ["Email and texts"],
    builds: "email-classification",
    popular: true,
  },
  {
    id: "eta",
    name: "Late load ETA updates",
    does: "Finds late loads, calls carriers for a new ETA, and emails customers.",
    workflows: ["Find late loads", "Call one carrier", "Email the customer"],
    agents: ["Carrier check calls", "Email and texts"],
  },
  {
    id: "pod",
    name: "Chase missing PODs",
    does: "Finds delivered loads with no POD and asks the carrier until it arrives.",
    workflows: ["Find loads missing a POD", "Ask one carrier", "Save the POD"],
    agents: ["Email and texts"],
  },
]

/** Workflows Moneiva noticed already hand work to each other, so it suggests grouping them. */
export const SUGGESTION = {
  name: "Late loads",
  why: "Late pickup alert hands late loads to Late load updates on its next run.",
  ids: ["latepickup", "late"],
}
