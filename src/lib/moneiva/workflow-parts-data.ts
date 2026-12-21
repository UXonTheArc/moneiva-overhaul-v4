// Workflows with parts: one workflow made of several parts that call or feed each other. Synthetic.
// Based on client feedback: "Grouping BOLs" needs 5 parts; an email classifier calls a different part per type.
// Each part has its own start (a schedule, an event, or "called by another part") and its own steps.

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
  /** The part's own steps, shown and edited on the same canvas. */
  steps: string[]
  last: string
  /** For fan-out: the kind of email that sends work here. */
  branch?: string
  href?: string
}

export type MultiFlow = {
  id: string
  name: string
  desc: string
  status: "live" | "off"
  replaces?: { name: string; status: "live" | "off"; note: string }
  parts: Part[]
  /** The parts that start on their own, in the order they must be turned on. */
  turnOnOrder: string[]
  today: { n: string; label: string }[]
  runs: FlowRun[]
  /** Built by "Describe it" (AI). Not in the Workflows list until someone creates it. */
  hidden?: boolean
}

/** One step of a run: which part did what, and how it ended. */
export type RunTrail = { part: number; title: string; detail: string; time: string; state: "done" | "fail" | "wait" | "skip" }
/** A run of a multi-part workflow, with what happened in each part and what to do next. */
export type FlowRun = {
  id: string
  when: string
  story: string
  result: "Done" | "Waiting" | "Couldn't finish"
  /** Why it stopped or is waiting, and what fixes it. */
  why?: { title: string; text: string; agent?: string }
  trail: RunTrail[]
  /** First action is the main one. */
  actions: { label: string; href: string }[]
}
const T = (part: number, title: string, detail: string, time: string, state: RunTrail["state"] = "done"): RunTrail => ({ part, title, detail, time, state })

export const MULTI_FLOWS: MultiFlow[] = [
  {
    id: "pickup-confirmations",
    name: "Pickup confirmations",
    desc: "Sorts every email to the pickups desk, then confirms, cancels or changes each pickup in Acme, and chases any not confirmed yet.",
    status: "live",
    parts: [
      { id: "sort", n: 1, name: "Sort pickup emails", does: "Reads each email to the pickups desk and sends it to the right part", start: { kind: "event", text: "New email to pickups@example.test" }, calls: [{ id: "loads", how: "confirmations" }, { id: "cancel", how: "cancellations" }, { id: "change", how: "changes" }], agents: ["Email and texts"], steps: ["New email to pickups@", "Sort the pickup email", "Is it sure about the kind?", "Which kind of pickup email?"], last: "4 min ago" },
      { id: "loads", n: 2, name: "Read the loads", does: "Pulls every load out of a confirmation email", start: { kind: "called", by: "sort", text: "Called by 1" }, calls: [{ id: "check", how: "once per load" }], agents: ["Email and texts"], steps: ["Started by part 1", "Pull the loads out", "Is the list empty?", "For each load", "Start part 3"], last: "4 min ago" },
      { id: "check", n: 3, name: "Check one pickup", does: "Looks the pickup up in Acme and confirms it, or handles a cancel reason", start: { kind: "called", by: "loads", text: "Called by 2" }, agents: ["Email and texts", "Carrier check calls"], steps: ["Started by part 2", "Get the pickup", "Error?", "What's the status?", "Cancel reasons", "Confirm"], last: "4 min ago" },
      { id: "cancel", n: 4, name: "Handle a cancellation", does: "Cancels the pickup in Acme, or stops a truck already on the way", start: { kind: "called", by: "sort", text: "Called by 1" }, agents: ["Email and texts", "Carrier check calls"], steps: ["Started by part 1", "Read it", "Get the pickup", "Already cancelled?", "Truck on the way?", "Cancel"], last: "38 min ago" },
      { id: "change", n: 5, name: "Change a pickup", does: "Moves the date or window, asking dispatch when it's past cutoff", start: { kind: "called", by: "sort", text: "Called by 1" }, agents: ["Email and texts", "Carrier check calls"], steps: ["Started by part 1", "Read it", "Before cutoff?", "Save", "Ask dispatch"], last: "1 hour ago" },
      { id: "chase", n: 6, name: "Chase unconfirmed pickups", does: "Calls shippers whose pickup is close and still not confirmed", start: { kind: "schedule", text: "Every hour, 7 AM to 5 PM" }, agents: ["Carrier check calls"], steps: ["Every hour", "Find pickups not confirmed", "For each", "Within 2 hours?", "Call the shipper", "Save"], last: "Couldn't finish, 11:00 AM" },
    ],
    turnOnOrder: ["sort", "chase"],
    today: [
      { n: "64", label: "pickup emails sorted today" },
      { n: "41", label: "pickups confirmed" },
      { n: "2", label: "starts: new email and every hour" },
    ],
    runs: [
      { id: "p1", when: "Today, 11:42 AM", story: "Part 1 sorted a confirmation with 3 loads. Part 2 started part 3 three times. 3 pickups confirmed.", result: "Done",
        trail: [T(1, "Sort pickup emails", "Confirmation from a shipper, 96% sure.", "11:42 AM"), T(2, "Read the loads", "Found 3 loads.", "11:42 AM"), T(3, "Check one pickup", "3 pickups booked, 3 confirmation emails sent.", "11:43 AM")],
        actions: [{ label: "View in Activity", href: "/activity" }] },
      { id: "p2", when: "Today, 11:00 AM", story: "Part 6 found 4 pickups not confirmed. One step has no setting yet, so it couldn't save what the shipper said.", result: "Couldn't finish",
        why: { title: "A step needs a setting", text: "\"Save what they said\" in part 6 doesn't say what to save. Open part 6 and pick the field.", agent: "Carrier check calls" },
        trail: [T(6, "Find pickups not confirmed", "4 pickups for today.", "11:00 AM"), T(6, "Call the shipper", "2 shippers said ready.", "11:06 AM"), T(6, "Save what they said", "No field picked.", "failed", "fail")],
        actions: [{ label: "Open part 6", href: "/workflows/pickup-confirmations/parts/chase?edit=1" }, { label: "View in Activity", href: "/activity" }] },
    ],
  },
  {
    id: "grouping-bols",
    name: "Grouping BOLs",
    desc: "Groups new loads into one email per carrier, then follows up on each thread until the BOL comes back.",
    status: "off",
    replaces: { name: "BOL request emails (old)", status: "live", note: "Sends one email per load. Moneiva turns it off first when this goes live." },
    parts: [
      {
        id: "save-loads",
        n: 1,
        name: "Save loads",
        does: "Pulls new loads from Acme and saves them for grouping",
        start: { kind: "schedule", text: "Every 15 minutes" },
        feeds: { id: "group-loads", what: "new loads" },
        agents: [],
        steps: ["Every 15 minutes", "Look up new loads in Acme", "Skip loads that already have a BOL", "Save them for grouping"],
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
        steps: ["Every hour", "Take the saved loads", "Group them by carrier", "Start part 3 once for each carrier"],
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
        steps: ["Started by part 2, with one carrier's loads", "Email and texts writes one email listing every load", "Send it to the carrier", "Save the thread for follow-up"],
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
        steps: ["Every 2 hours", "Find carrier threads still waiting for a BOL", "Start part 5 once for each thread"],
        last: "Not running yet",
      },
      {
        id: "check-thread",
        n: 5,
        name: "Check one thread",
        does: "Reads the carrier's reply, saves any BOLs, and follows up on the rest",
        start: { kind: "called", by: "group-threads", text: "Called by 4" },
        agents: ["Email and texts", "Carrier check calls"],
        steps: ["Started by part 4, with one thread", "Email and texts reads the carrier's reply", "Save any BOLs to the loads in Acme", "If BOLs are still missing, follow up", "After 2 follow-ups, Carrier check calls phones the carrier"],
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
      { id: "g1", when: "Test run, Dec 14, 10:05 AM", story: "Part 2 grouped 31 loads for 6 carriers, then started part 3 six times. 6 emails sent to test inbox.", result: "Done",
        trail: [T(1, "Save loads", "Saved 31 new loads from Acme. Skipped 4 that already had a BOL.", "10:00 AM"), T(2, "Group new loads by carrier", "31 loads, 6 carriers.", "10:05 AM"), T(3, "First email to one carrier", "Ran 6 times. 6 emails sent to the test inbox.", "10:05 AM")],
        actions: [{ label: "View in Activity", href: "/activity?workflow=Grouping%20BOLs" }] },
      { id: "g2", when: "Test run, Dec 14, 12:00 PM", story: "Part 4 found 6 threads waiting for a BOL, then started part 5 six times. 4 BOLs saved, 2 follow-ups sent.", result: "Done",
        trail: [T(4, "Group threads waiting for a BOL", "Found 6 open threads.", "12:00 PM"), T(5, "Check one thread", "Ran 6 times. 4 BOLs saved to Acme, 2 follow-up emails sent.", "12:02 PM")],
        actions: [{ label: "View in Activity", href: "/activity?workflow=Grouping%20BOLs" }] },
      { id: "g3", when: "Test run, Dec 14, 2:00 PM", story: "Part 4 found 2 threads. Part 5 couldn't read one attachment and sent it to Needs you.", result: "Waiting",
        why: { title: "Waiting for a person", text: "Swift Lines replied with a scanned BOL that was too blurry to read. It's in Needs you so someone can enter the BOL number. The other thread finished." },
        trail: [T(4, "Group threads waiting for a BOL", "Found 2 open threads.", "2:00 PM"), T(5, "Check one thread: Northwind Freight", "BOL saved to Acme.", "2:01 PM"), T(5, "Check one thread: Swift Lines", "Attachment too blurry to read. Sent to Needs you.", "waiting", "wait")],
        actions: [{ label: "Open in Needs you", href: "/inbox" }, { label: "View in Activity", href: "/activity?workflow=Grouping%20BOLs&item=w5" }] },
    ],
  },
  {
    id: "email-classification",
    name: "Email classification",
    desc: "Reads each new email, decides what kind it is, and runs the part for that kind.",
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
        steps: ["New email to service@example.test", "The Operator reads it and picks its kind", "Start the part for that kind"],
        last: "2 min ago",
      },
      { id: "rate", n: 2, name: "Send rate quote", does: "Looks up the lane and replies with a quote", start: { kind: "called", by: "classify", text: "Called by 1" }, agents: ["Email and texts"], steps: ["Started by part 1", "Look up the lane in Acme", "Reply with the quote"], last: "14 min ago", branch: "Rate request" },
      { id: "pod", n: 3, name: "Send proof of delivery", does: "Finds the signed POD in Acme and sends it", start: { kind: "called", by: "classify", text: "Called by 1" }, agents: ["Email and texts"], steps: ["Started by part 1", "Find the signed POD in Acme", "Reply with it attached"], last: "31 min ago", branch: "Proof of delivery" },
      { id: "damage", n: 4, name: "Damage report follow-up", does: "Calls the site, then tells claims or the customer", start: { kind: "called", by: "classify", text: "Called by 1" }, agents: ["Email and texts", "OS&D check calls"], steps: ["Started by part 1", "Find the PRO and the site", "OS&D check calls phones the site", "Tell claims or the customer"], last: "Couldn't finish, 7:10 AM", branch: "Damage report", href: "/workflows/damage-report" },
      { id: "pickup", n: 5, name: "Book a pickup", does: "Books the pickup in Acme and sends the number", start: { kind: "called", by: "classify", text: "Called by 1" }, agents: ["Email and texts"], steps: ["Started by part 1", "Book the pickup in Acme", "Reply with the pickup number"], last: "1 hour ago", branch: "Pickup request" },
      { id: "billing", n: 6, name: "Route to billing", does: "Forwards invoice questions to the billing team", start: { kind: "called", by: "classify", text: "Called by 1" }, agents: [], steps: ["Started by part 1", "Forward to billing@example.test"], last: "3 hours ago", branch: "Invoice question" },
      { id: "other", n: 7, name: "Send to Needs you", does: "Anything it can't place waits for a person", start: { kind: "called", by: "classify", text: "Called by 1" }, agents: [], steps: ["Started by part 1", "Put it in Needs you for a person"], last: "25 min ago", branch: "Anything else" },
    ],
    turnOnOrder: ["classify"],
    today: [
      { n: "41", label: "emails classified today" },
      { n: "6", label: "kinds of email, one part each" },
      { n: "1", label: "couldn't finish (Damage report)" },
    ],
    runs: [
      { id: "e1", when: "Today, 10:42 AM", story: "Part 1 read a rate request from Bluefin Supply and started part 2. Quote sent.", result: "Done",
        trail: [T(1, "Classify new email", "Rate request from Bluefin Supply.", "10:42 AM"), T(2, "Send rate quote", "Chicago to Dallas, 2 pallets. Quote sent.", "10:42 AM")],
        actions: [{ label: "View in Activity", href: "/activity?workflow=Email%20classification&item=w1" }] },
      { id: "e2", when: "Today, 10:20 AM", story: "Part 1 read a pickup request from Litware and started part 5. Pickup 88290 booked.", result: "Done",
        trail: [T(1, "Classify new email", "Pickup request from Litware.", "10:20 AM"), T(5, "Book a pickup", "Pickup 88290 booked in Acme for Dec 18. Number sent.", "10:21 AM")],
        actions: [{ label: "View in Activity", href: "/activity?workflow=Email%20classification&item=w2" }] },
      { id: "e3", when: "Today, 7:10 AM", story: "Part 1 read a damage report and started part 4. OS&D check calls couldn't place the call.", result: "Couldn't finish",
        why: { title: "Why it couldn't finish", text: "OS&D check calls couldn't place the call. Its number (555) 010-0199 can no longer place calls. Pick another number on the agent, then run it again. Nobody has been told about the damage yet.", agent: "OS&D check calls" },
        trail: [T(1, "Classify new email", "Damage report from morgan@example.test, PRO 0300100456.", "7:10 AM"), T(4, "Damage report follow-up", "OS&D check calls couldn't place the call to Fabrikam Foods.", "failed", "fail"), T(4, "Tell claims or the customer", "Skipped because the call didn't happen.", "", "skip")],
        actions: [{ label: "Fix the agent", href: "/agents/osd" }, { label: "Run it again", href: "#rerun" }, { label: "View in Activity", href: "/activity?workflow=Email%20classification&item=w3" }] },
    ],
  },
  {
    id: "missed-pickup-recovery",
    hidden: true,
    name: "Missed pickup recovery",
    desc: "Built with AI from: \"When a pickup is missed, call the carrier to rebook it, and tell the customer the new time. If the carrier doesn't answer in 2 hours, send it to Needs you.\"",
    status: "off",
    parts: [
      {
        id: "find-missed",
        n: 1,
        name: "Find missed pickups",
        does: "Checks Acme for loads whose pickup window passed with no pickup",
        start: { kind: "schedule", text: "Every 30 minutes, 6 AM to 8 PM" },
        calls: [{ id: "rebook", how: "once per missed pickup" }],
        agents: [],
        steps: ["Every 30 minutes, 6 AM to 8 PM", "Find loads in Acme past their pickup window with no pickup", "Skip loads already being rebooked", "Start part 2 once for each missed pickup"],
        last: "Not running yet",
      },
      {
        id: "rebook",
        n: 2,
        name: "Rebook with the carrier",
        does: "Calls the carrier for a new pickup time and saves it in Acme",
        start: { kind: "called", by: "find-missed", text: "Called by 1" },
        calls: [{ id: "tell-customer", how: "when a new time is booked" }],
        agents: ["Carrier check calls"],
        steps: ["Started by part 1, with one load", "Carrier check calls phones the carrier for a new pickup time", "Save the new time on the load in Acme", "If no answer in 2 hours, put it in Needs you", "Start part 3 with the new time"],
        last: "Not running yet",
      },
      {
        id: "tell-customer",
        n: 3,
        name: "Tell the customer",
        does: "Emails the customer the new pickup time",
        start: { kind: "called", by: "rebook", text: "Called by 2" },
        agents: ["Email and texts"],
        steps: ["Started by part 2, with the new time", "Email and texts writes to the customer's contact", "Log it on the load in Acme"],
        last: "Not running yet",
      },
    ],
    turnOnOrder: ["find-missed"],
    today: [
      { n: "0", label: "missed pickups found today" },
      { n: "1", label: "schedule to turn on" },
      { n: "3", label: "parts, built with AI" },
    ],
    runs: [],
  },
]

export const multiFlowById = (id: string) => MULTI_FLOWS.find((s) => s.id === id)

/** Every agent that takes part in a workflow's parts. */
export const agentsIn = (s: MultiFlow) => [...new Set(s.parts.flatMap((p) => p.agents))]

/** Multi-part workflows and parts an agent works in, for the agent's "Where it works" tab. */
export const whereAgentWorks = (agentName: string) =>
  MULTI_FLOWS.filter((s) => !s.hidden).map((s) => ({ flow: s, parts: s.parts.filter((p) => p.agents.includes(agentName)) })).filter((x) => x.parts.length)

export const activityForAgent = (agent: string, situation?: string, workflow?: string) =>
  `/activity?agent=${encodeURIComponent(agent)}${situation ? `&type=${encodeURIComponent(situation)}` : ""}${workflow ? `&workflow=${encodeURIComponent(workflow)}` : ""}`

/** Templates: ready-made workflows. Picking one builds every part, already wired together. */
export type Template = { id: string; name: string; does: string; parts: string[]; agents: string[]; builds?: string; popular?: boolean }
export const TEMPLATES: Template[] = [
  {
    id: "bols",
    name: "Group BOLs by carrier",
    does: "One email per carrier for every load that needs a BOL, then follow-ups until each BOL comes back.",
    parts: ["Save loads", "Group new loads by carrier", "First email to one carrier", "Group threads waiting for a BOL", "Check one thread"],
    agents: ["Email and texts", "Carrier check calls"],
    builds: "grouping-bols",
    popular: true,
  },
  {
    id: "classify",
    name: "Sort email by kind",
    does: "Reads each new email and hands it to the right workflow for its kind.",
    parts: ["Classify new email", "One part per kind of email"],
    agents: ["Email and texts"],
    builds: "email-classification",
    popular: true,
  },
  {
    id: "eta",
    name: "Late load ETA updates",
    does: "Finds late loads, calls carriers for a new ETA, and emails customers.",
    parts: ["Find late loads", "Call one carrier", "Email the customer"],
    agents: ["Carrier check calls", "Email and texts"],
  },
  {
    id: "pod",
    name: "Chase missing PODs",
    does: "Finds delivered loads with no POD and asks the carrier until it arrives.",
    parts: ["Find loads missing a POD", "Ask one carrier", "Save the POD"],
    agents: ["Email and texts"],
  },
]

/** Workflows Moneiva noticed already hand work to each other, so it suggests joining them into one. */
export const SUGGESTION = {
  name: "Late loads",
  why: "Late pickup alert hands late loads to Late load updates on its next run.",
  ids: ["latepickup", "late"],
}
