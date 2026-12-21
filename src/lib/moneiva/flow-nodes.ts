// The real steps inside each part of a multi-part workflow: typed nodes that branch, loop and start other parts.
// Synthetic data. Shapes follow what today's workflow editor offers (decisions, switches with cases,
// AI agent steps, system lookups, loops, set variable), written in plain words.

import type { Part } from "./workflow-parts-data"

export type NodeType =
  | "trigger"
  | "agent"
  | "decision"
  | "switch"
  | "lookup"
  | "update"
  | "loop"
  | "set"
  | "email"
  | "wait"
  | "needs"
  | "startPart"
  | "end"
  // Moneiva team only
  | "api"
  | "code"
  | "memory"

export type Cond = { v: string; op: string; val: string }
export type Branch = { id: string; label: string; value?: string; nodes: FNode[] }
export type FNode = {
  id: string
  type: NodeType
  label: string
  cfg: Record<string, string | string[] | Cond[] | undefined>
  branches?: Branch[]
  /** Shown on the node as an amber pill, e.g. a step with a missing setting. */
  warn?: string
}

export const NODE_TYPES: { type: NodeType; name: string; hint: string; internal?: boolean }[] = [
  { type: "agent", name: "AI agent", hint: "An agent reads, writes, calls or decides" },
  { type: "decision", name: "Decision", hint: "Yes or no, then two paths" },
  { type: "switch", name: "Switch", hint: "One path per value, plus a default" },
  { type: "lookup", name: "Look up in Acme", hint: "Get a load, pickup or contact" },
  { type: "update", name: "Update Acme", hint: "Save a value to the load" },
  { type: "loop", name: "For each", hint: "Repeat the next steps for every item" },
  { type: "set", name: "Set variable", hint: "Remember a value for later steps" },
  { type: "email", name: "Send email", hint: "Write to a contact" },
  { type: "wait", name: "Wait", hint: "Pause, then carry on" },
  { type: "needs", name: "Send to Needs you", hint: "A person takes it from here" },
  { type: "startPart", name: "Start another part", hint: "Hand work to a part of this workflow" },
  { type: "end", name: "End", hint: "Stop this path" },
  { type: "memory", name: "Search memory", hint: "What Moneiva knows about this sender or load", internal: true },
  { type: "api", name: "Call an API", hint: "Any system with an API", internal: true },
  { type: "code", name: "Run a script", hint: "Reshape data between steps", internal: true },
]
export const INTERNAL_TYPES: NodeType[] = NODE_TYPES.filter((t) => t.internal).map((t) => t.type)
export const typeName = (t: NodeType) => (t === "trigger" ? "Starts when" : NODE_TYPES.find((x) => x.type === t)?.name ?? t)

/** What a node hands to the steps after it. These are the variables you can drop into later steps. */
export function outputsOf(n: FNode): string[] {
  const list = (k: string) => (Array.isArray(n.cfg[k]) ? (n.cfg[k] as string[]) : [])
  switch (n.type) {
    case "trigger":
      return ["Run ID", "Run link", "Started at", ...list("gets")]
    case "agent":
    case "lookup":
    case "api":
    case "code":
    case "memory":
      return [...list("outputs"), "Step link"]
    case "loop":
      return ["Current item", "Item number", "Total items", ...list("fields")]
    case "set":
      return [String(n.cfg.name || "New variable")]
    case "update":
    case "email":
      return ["Step link", "Status"]
    default:
      return []
  }
}

/** The one-line summary shown under a node's name. */
export function subOf(n: FNode, parts: Part[] = []): string {
  const c = n.cfg
  switch (n.type) {
    case "trigger":
      return String(c.when ?? "")
    case "agent":
      return `AI agent · ${c.agent || "Pick an agent"}`
    case "decision":
      return ""
    case "switch":
      return `${(n.branches ?? []).filter((b) => b.label !== "Default").length} cases + default`
    case "lookup":
      return `Acme · ${c.action || "Pick what to look up"}`
    case "update":
      return `Acme · ${c.action || "Pick what to save"}`
    case "loop":
      return `For each ${c.each || "item"} in ${c.items || "…"}`
    case "set":
      return `Set variable · ${c.name || ""}`
    case "email":
      return `Send email · to ${c.to || "…"}`
    case "wait":
      return `Wait ${c.for || ""}`
    case "needs":
      return "Send to Needs you"
    case "memory":
      return `Search memory · ${c.query || "…"}`
    case "api":
      return `${c.method || "GET"} ${c.url || "Add a URL"}`
    case "code":
      return "Run a script"
    case "startPart": {
      const p = parts.find((x) => x.id === c.part)
      return p ? `Starts part ${p.n}${c.how ? `, ${c.how}` : ""}` : "Pick a part"
    }
    default:
      return "Stop here"
  }
}

export const countNodes = (nodes: FNode[]): number => nodes.reduce((s, n) => s + 1 + (n.branches ?? []).reduce((t, b) => t + countNodes(b.nodes), 0), 0)

// ---------- tiny builders so the graphs below stay readable ----------
let seq = 0
const id = () => `n${++seq}`
const N = (type: NodeType, label: string, cfg: FNode["cfg"] = {}, branches?: Branch[], warn?: string): FNode => ({ id: id(), type, label, cfg, branches, warn })
const B = (label: string, nodes: FNode[], value?: string): Branch => ({ id: id(), label, value, nodes })
const yesNo = (yes: FNode[], no: FNode[]) => [B("Yes", yes), B("No", no)]
const C = (v: string, op: string, val = ""): Cond[] => [{ v, op, val }]
const start = (part: string, how = "") => N("startPart", "", { part, how })

// ---------- Pickup confirmations: the big example ----------
const PICKUP: Record<string, FNode[]> = {
  sort: [
    N("trigger", "New email to pickups@", { when: "New email to pickups@example.test", gets: ["Email subject", "Email body", "Sender", "Attachments"] }),
    N("memory", "Look up the sender's history", { query: "{Sender}", outputs: ["Usual loads", "Past situations", "Notes"] }),
    N("agent", "Sort the pickup email", { agent: "Email and texts", engine: "Classifier", ask: "Read the email and say which kind of pickup message it is: confirmation, cancellation, change, or something else.", outputs: ["Category", "Confidence"] }),
    N("decision", "Is it sure about the kind?", { conds: C("Confidence", "is at least", "80%") }, yesNo(
      [
        N("switch", "Which kind of pickup email?", { field: ["Category"] }, [
          B("Confirmation", [start("loads", "once per email")], "Confirmation"),
          B("Cancellation", [start("cancel", "once per email")], "Cancellation"),
          B("Change", [start("change", "once per email")], "Change"),
          B("Default", [N("needs", "Not a pickup email", { queue: "Pickups desk", note: "The Operator couldn't place this email." })]),
        ]),
      ],
      [N("needs", "Not sure what it is", { queue: "Pickups desk", note: "Sorted with low confidence. Check the kind." })]
    )),
  ],
  loads: [
    N("trigger", "Started by part 1", { when: "Started by part 1, with one email", gets: ["Email body", "Sender"] }),
    N("agent", "Pull the loads out of the email", { agent: "Email and texts", ask: "List every load in the email with its PRO, BOL, PO and pickup date.", outputs: ["Loads", "Load count"] }),
    N("decision", "Is the loads list empty?", { conds: C("Load count", "is", "0") }, yesNo(
      [N("needs", "No load numbers found", { queue: "Pickups desk", note: "Ask the sender for a PRO or BOL." })],
      [
        N("loop", "Parse loads 1 at a time", { items: "Loads", each: "load", fields: ["PRO number", "BOL number", "PO number", "Pickup date", "Shipper name", "Shipper zip"] }),
        start("check", "once per load"),
      ]
    )),
  ],
  check: [
    N("trigger", "Started by part 2", { when: "Started by part 2, with one load", gets: ["PRO number", "Pickup date", "Shipper name"] }),
    N("lookup", "Get the pickup", { action: "Get pickup by PRO", input: "{PRO number}", outputs: ["Pickup status", "Pickup number", "Pickup date (Acme)", "Cancel reason", "Pickup facility", "API error"] }),
    N("decision", "Did Acme return an error?", { conds: C("API error", "is not empty") }, yesNo(
      [
        N("wait", "Wait and try again", { for: "15 minutes" }),
        N("lookup", "Get the pickup again", { action: "Get pickup by PRO", input: "{PRO number}", outputs: ["Pickup status", "API error"] }),
        N("decision", "Still an error?", { conds: C("API error", "is not empty") }, yesNo(
          [N("needs", "Acme isn't answering", { queue: "Pickups desk", note: "Acme lookup failed twice." })],
          [N("end", "Carry on next run")]
        )),
      ],
      [
        N("switch", "What's the pickup status?", { field: ["Pickup status"] }, [
          B("Booked", [
            N("decision", "Is pickup date today?", { conds: C("Pickup date (Acme)", "is", "today") }, yesNo(
              [N("email", "Confirm today's pickup", { to: "{Sender}", subject: "Pickup {Pickup number} confirmed for today", body: "Hi, pickup {Pickup number} for PRO {PRO number} is confirmed for today at {Pickup facility}.", writer: "Email and texts" })],
              [
                N("api", "Check the carrier's tracking", { method: "GET", url: "carrier-api.example.test/pickups/{Pickup number}", outputs: ["Driver assigned", "ETA"] }),
                N("update", "Mark it confirmed", { action: "Set pickup to Confirmed", input: "{Pickup number}" }),
                N("email", "Confirm the pickup date", { to: "{Sender}", subject: "Pickup {Pickup number} confirmed", body: "Your pickup is confirmed for {Pickup date (Acme)}.", writer: "Email and texts" }),
              ]
            )),
          ], "Booked"),
          B("Cancelled", [
            N("switch", "Cancel reasons check", { field: ["Cancel reason"] }, [
              B("No freight", [
                N("agent", "Who cancelled the freight?", { agent: "Carrier check calls", ask: "Call the terminal and ask who cancelled the pickup and why.", outputs: ["Cancelled by", "Call notes"] }),
                N("email", "Tell the shipper", { to: "{Sender}", subject: "Pickup {Pickup number} was cancelled", body: "The pickup was cancelled by {Cancelled by}. Reply to rebook.", writer: "Email and texts" }),
              ], "No Freight"),
              B("Duplicate", [N("set", "Set duplicate cancel", { name: "Duplicate cancel", value: "Yes" }), N("end", "Nothing to send")], "Duplicate"),
              B("Error", [N("needs", "Cancelled by mistake?", { queue: "Pickups desk", note: "Acme says it was cancelled in error." })], "Error"),
              B("Default", [N("needs", "Unknown cancel reason", { queue: "Pickups desk", note: "" })]),
            ]),
          ], "Cancelled"),
          B("Not found", [N("needs", "Pickup not in Acme", { queue: "Pickups desk", note: "No pickup for this PRO." })], "Not found"),
          B("Default", [N("end", "Leave it")]),
        ]),
      ]
    )),
  ],
  cancel: [
    N("trigger", "Started by part 1", { when: "Started by part 1, with one email", gets: ["Email body", "Sender"] }),
    N("agent", "Read the cancellation", { agent: "Email and texts", ask: "Find the pickup number or PRO they want cancelled, and the reason.", outputs: ["Pickup number", "PRO number", "Reason"] }),
    N("lookup", "Get the pickup", { action: "Get pickup by number", input: "{Pickup number}", outputs: ["Pickup status", "Pickup date (Acme)"] }),
    N("decision", "Is it already cancelled?", { conds: C("Pickup status", "is", "Cancelled") }, yesNo(
      [N("email", "Say it's already cancelled", { to: "{Sender}", subject: "Pickup {Pickup number} is already cancelled", body: "", writer: "Email and texts" })],
      [
        N("decision", "Is the truck already on the way?", { conds: C("Pickup date (Acme)", "is", "today") }, yesNo(
          [N("agent", "Call dispatch to stop the truck", { agent: "Carrier check calls", ask: "Call dispatch and ask them to cancel the stop.", outputs: ["Dispatch agreed"] }), N("needs", "Check the truck was stopped", { queue: "Pickups desk", note: "" })],
          [
            N("update", "Cancel the pickup", { action: "Cancel pickup", input: "{Pickup number}" }),
            N("email", "Confirm the cancellation", { to: "{Sender}", subject: "Pickup {Pickup number} cancelled", body: "Done. Pickup {Pickup number} is cancelled.", writer: "Email and texts" }),
          ]
        )),
      ]
    )),
  ],
  change: [
    N("trigger", "Started by part 1", { when: "Started by part 1, with one email", gets: ["Email body", "Sender"] }),
    N("agent", "Read the change", { agent: "Email and texts", ask: "Find the pickup and what should change: date, time window or address.", outputs: ["Pickup number", "New date", "New window", "New address"] }),
    N("decision", "Is the new date before the 2 PM cutoff?", { conds: C("New date", "is after", "today 2 PM") }, yesNo(
      [
        N("update", "Save the change", { action: "Change pickup", input: "{Pickup number}" }),
        N("email", "Confirm the change", { to: "{Sender}", subject: "Pickup {Pickup number} updated", body: "", writer: "Email and texts" }),
      ],
      [
        N("agent", "Ask dispatch if they can do it", { agent: "Carrier check calls", ask: "Call dispatch and ask if they can still make the new time.", outputs: ["Dispatch agreed", "Call notes"] }),
        N("decision", "Did dispatch agree?", { conds: C("Dispatch agreed", "is", "Yes") }, yesNo(
          [N("update", "Save the change", { action: "Change pickup", input: "{Pickup number}" }), N("email", "Confirm the change", { to: "{Sender}", subject: "Pickup {Pickup number} updated", body: "", writer: "Email and texts" })],
          [N("needs", "Dispatch said no", { queue: "Pickups desk", note: "Offer the next open day." })]
        )),
      ]
    )),
  ],
  chase: [
    N("trigger", "Every hour, 7 AM to 5 PM", { when: "Every hour, 7 AM to 5 PM" }),
    N("lookup", "Find pickups not confirmed", { action: "Find pickups booked for today, not confirmed", input: "", outputs: ["Pickups", "Pickup count"] }),
    N("loop", "Check each pickup", { items: "Pickups", each: "pickup", fields: ["Pickup number", "Window starts", "Shipper phone"] }),
    N("decision", "Is the window less than 2 hours away?", { conds: C("Window starts", "is within", "2 hours") }, yesNo(
      [
        N("agent", "Call the shipper", { agent: "Carrier check calls", ask: "Call the shipper and confirm the freight is ready.", outputs: ["Ready", "Call notes"] }),
        N("update", "Save what they said", { action: "", input: "{Pickup number}" }, undefined, "Pick what to save"),
      ],
      [N("end", "Check again next hour")]
    )),
  ],
}

// ---------- Email classification: the classifier part ----------
const CLASSIFY: FNode[] = [
  N("trigger", "New email to service@", { when: "New email to service@example.test", gets: ["Email subject", "Email body", "Sender"] }),
  N("agent", "Classify new email", { agent: "Email and texts", ask: "Say which kind of email this is.", outputs: ["Kind", "Confidence"] }),
  N("switch", "Which kind of email?", { field: ["Kind"] }, [
    B("Rate request", [start("rate")], "Rate request"),
    B("Proof of delivery", [start("pod")], "Proof of delivery"),
    B("Damage report", [start("damage")], "Damage report"),
    B("Pickup request", [start("pickup")], "Pickup request"),
    B("Invoice question", [start("billing")], "Invoice question"),
    B("Default", [start("other")]),
  ]),
]

const GRAPHS: Record<string, Record<string, FNode[]>> = {
  "pickup-confirmations": PICKUP,
  "email-classification": { classify: CLASSIFY },
}

/** Turns a part's plain steps into typed nodes, for parts that have no hand-made graph. */
function fromSteps(p: Part, parts: Part[]): FNode[] {
  const out: FNode[] = [N("trigger", p.steps[0] ?? p.start.text, { when: p.start.text })]
  let tail = out
  for (const raw of p.steps.slice(1)) {
    const s = raw.trim()
    const m = s.match(/^(?:If|After) (.+?), (.+)$/i)
    const startM = s.match(/^Start part (\d+)\s*(.*)$/i)
    let node: FNode
    if (m) {
      const yes = /needs you/i.test(m[2]) ? N("needs", m[2], { queue: "Your team", note: "" }) : N("agent", m[2], { agent: p.agents.at(-1) ?? "Email and texts", ask: m[2], outputs: ["Result"] })
      node = N("decision", m[1].replace(/\.$/, "") + "?", { conds: C("Result", "is", m[1]) }, [B("Yes", [yes]), B("No", [])])
      tail.push(node)
      tail = node.branches![1].nodes
      continue
    } else if (startM) {
      const target = parts.find((x) => x.n === Number(startM[1]))
      node = N("startPart", "", { part: target?.id, how: startM[2].replace(/^(once )?/, "once ").trim() === "once" ? "" : startM[2] })
    } else if (/Needs you/i.test(s)) node = N("needs", s, { queue: "Your team", note: "" })
    else if (/^(Every|Started by)/i.test(s)) continue
    else {
      const agent = p.agents.find((a) => s.includes(a))
      if (agent) node = N("agent", s.replace(agent, "").trim().replace(/^./, (c) => c.toUpperCase()), { agent, ask: s, outputs: ["Result"] })
      else if (/^(Find|Look up|Get)/i.test(s) && /Acme/i.test(s)) node = N("lookup", s, { action: s.replace(/ in Acme/i, ""), input: "", outputs: ["Results"] })
      else if (/^(Save|Book|Log|Update|Mark)/i.test(s)) node = N("update", s, { action: s.replace(/ (in|to|on) (the load in )?Acme/i, ""), input: "" })
      else if (/^(Reply|Email|Forward|Send)/i.test(s)) node = N("email", s, { to: "{Sender}", subject: "", body: "", writer: "Email and texts" })
      else if (/^Wait/i.test(s)) node = N("wait", s, { for: s.replace(/^Wait /i, "") })
      else node = N("agent", s, { agent: p.agents[0] ?? "Email and texts", ask: s, outputs: ["Result"] })
    }
    tail.push(node)
  }
  return out
}

const cache = new Map<string, FNode[]>()
/** The typed steps of one part. Same ids every time it's asked for, so server and browser match. */
export function graphOf(flowId: string, p: Part, parts: Part[]): FNode[] {
  const key = `${flowId}/${p.id}`
  if (!cache.has(key)) {
    // Ids from the part's own position, so they don't depend on which graph was built first.
    let i = 0
    const reId = (ns: FNode[]): FNode[] =>
      ns.map((n) => ({ ...n, id: `${p.id}-${++i}`, branches: n.branches?.map((b) => ({ ...b, id: `${p.id}-b${++i}`, nodes: reId(b.nodes) })) }))
    cache.set(key, reId(GRAPHS[flowId]?.[p.id] ?? fromSteps(p, parts)))
  }
  return cache.get(key)!
}
