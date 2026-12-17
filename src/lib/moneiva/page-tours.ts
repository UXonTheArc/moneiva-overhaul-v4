// Guide me: a short guided tour per page. Each step points at something on the page.
// A target is found by its text (the first visible element whose text starts with it),
// optionally widened to a container (`up`, a CSS selector for closest()) and then `parents` levels up.
// A step with no target shows in the middle of the screen. Steps whose target isn't on the page are skipped.

import { MULTI_FLOWS } from "./workflow-parts-data"

export type TourTarget = { text?: string; sel?: string; tag?: string; up?: string; parents?: number }
export type TourStep = { title: string; body: string; target?: TourTarget }

const CARD = '[data-slot="card"]'

const TOURS: Record<string, TourStep[]> = {
  "/": [
    { title: "Your day at a glance", body: "The greeting sums up what your agents did today. The bold numbers are the ones that matter.", target: { text: "Good morning", tag: "h1", parents: 1 } },
    { title: "Every agent, one row", body: "Each card is one agent: how much it did today, and whether it needs you. Red means it stopped.", target: { text: "Email and texts", up: CARD, parents: 1 } },
    { title: "Your KPIs", body: "Charts you pinned from Trends. Each one names the agent and field it comes from.", target: { text: "Your KPIs", tag: "h2", parents: 1 } },
    { title: "Where the Operator stands", body: "Each situation and how far the Operator has come with it: Learn, Shadow, Review or Autopilot.", target: { text: "Where the Operator is", tag: "h2", parents: 1 } },
  ],
  "/inbox": [
    { title: "Work waiting for a person", body: "Replies to approve, calls to follow up, and new situations to name. Filter by kind here.", target: { sel: 'main [data-slot="tabs-list"]' } },
    { title: "Oldest first", body: "Pick any item. The oldest waits at the top so nothing sits too long.", target: { text: "Oldest first", up: CARD } },
    { title: "What it wants to do", body: "The suggested reply, the full email thread, and what the agent checked before writing it.", target: { text: "Suggested reply", tag: "button", up: CARD } },
    { title: "You decide", body: "Send it, edit it first, or don't send. Every choice teaches the Operator.", target: { text: "Send reply", tag: "button", parents: 1 } },
  ],
  "/activity": [
    { title: "Everything your agents did", body: "Every email, call and workflow run, newest first.", target: { sel: "main table", up: CARD } },
    { title: "Narrow it down", body: "Filter by agent, channel, status or situation. Active filters turn solid blue.", target: { text: "Agent", tag: "button", parents: 1 } },
    { title: "Open any row", body: "A row opens the whole story: a summary, the conversation, and each step it took.", target: { sel: "main tbody tr" } },
  ],
  "/operator": [
    { title: "What the Operator knows", body: "Facts from your documents and past email, the situations it recognizes, and your team's rules.", target: { text: "48facts it knows", up: CARD, parents: 1 } },
    { title: "Four steps to Autopilot", body: "Each situation moves from Learn to Shadow to Review to Autopilot. A person always decides when it moves up.", target: { text: "How much it does on its own", tag: "h2", parents: 1 } },
    { title: "Ready to move up", body: "Situations where it matched your team often enough to take on more.", target: { text: "Ready to move up", tag: "h2", parents: 1 } },
  ],
  "/playbook": [
    { title: "Situations and rules", body: "Situations are the kinds of work the Operator recognizes. Rules are what your team says it must always do.", target: { sel: 'main [data-slot="tabs-list"]' } },
    { title: "Grouped by stage", body: "Situations are grouped by how far along they are. Pick one to see it.", target: { text: "Pickup status without a reference", tag: "button", up: CARD } },
    { title: "Where it stands", body: "The stage, how often it matched your team, and the Situation recap of what happened last time.", target: { sel: "main h2", up: CARD } },
    { title: "Move it up when you're ready", body: "Change stage moves it to the next step. It never moves on its own.", target: { text: "Change stage", tag: "button" } },
  ],
  "/training": [
    { title: "What it learns from", body: "Your inboxes and documents. Open either one to see the details, add an inbox or upload documents.", target: { text: "Inboxes", tag: "button", up: CARD, parents: 1 } },
    { title: "Check what it learned", body: "Threads from your history. For each one, see what your team did and what the Operator would do.", target: { text: "Check first", up: CARD } },
    { title: "Is it right?", body: "Mark it right or not right. Anything you don't mark counts as correct.", target: { text: "Looks right", tag: "button", parents: 1 } },
    { title: "Keep going", body: "Next thread skips the ones you already marked.", target: { text: "Next thread", tag: "button" } },
  ],
  "/agents": [
    { title: "Task agents", body: "Agents that follow a script: calls, texts, file updates. Workflows tell them when to run.", target: { text: "Carrier check calls", up: CARD, parents: 1 } },
    { title: "Make a new one", body: "Create agent walks you through it in five short steps.", target: { text: "Create agent", tag: "button" } },
  ],
  "/workflows": [
    { title: "Every workflow", body: "What starts each one, which agents it uses, and how its last run went.", target: { sel: "main table", up: CARD } },
    { title: "Bigger jobs have parts", body: "A workflow can have parts, each with its own schedule. Grouping BOLs has 5.", target: { text: "5 parts" } },
    { title: "Moneiva noticed something", body: "When two workflows hand work to each other, you can join them into one.", target: { text: "2 workflows work together", parents: 2 } },
    { title: "Start a new one", body: "From scratch, from a template, or by combining workflows you have.", target: { text: "New workflow", tag: "button" } },
  ],
  "/workflows/damage-report": [
    { title: "One workflow, start to finish", body: "Read it top to bottom: what starts it, each agent, the check, and the two branches.", target: { text: "1Starts when", tag: "button", parents: 3 } },
    { title: "A check splits the path", body: "If the site confirms a problem, claims approves. If not, the Operator tells the customer.", target: { text: "4CheckDid the site", tag: "button" } },
    { title: "Runs and settings", body: "Runs shows every run and where it ended. Settings holds its status and connections.", target: { sel: 'main [data-slot="tabs-list"]' } },
    { title: "Change it", body: "Edit canvas lets you change any step. Changes are a draft until you publish.", target: { text: "Edit canvas", tag: "button" } },
  ],
}

const AGENT: TourStep[] = [
  { title: "One agent", body: "Who it is, what it may do, and where it works.", target: { tag: "h1", text: "", parents: 2 } },
  { title: "Its tabs", body: "Where it works lists each workflow it's part of, with links to its activity. Situations shows what it handles.", target: { sel: 'main [data-slot="tabs-list"]' } },
  { title: "Try it safely", body: "Test agent runs it without sending anything or placing real calls.", target: { text: "Test agent", tag: "button" } },
]

const MULTI: TourStep[] = [
  { title: "One workflow with parts", body: "A bigger job split into parts. Each lane starts on its own schedule; the parts to its right run when they're started." },
  { title: "A lane", body: "This lane runs on its own schedule. The arrow shows it starting the next part once for each item it finds.", target: { text: "Lane", up: "div.rounded-xl" } },
  { title: "Hand-offs between lanes", body: "A dashed arrow means one part saves its results and the next lane picks them up on its own run.", target: { text: "Part 1 hands", parents: 1 } },
  { title: "Change it", body: "Edit canvas: click any part to change its start, steps and what it connects to, or add a part.", target: { text: "Edit canvas", tag: "button" } },
  { title: "Turn it on in order", body: "Turn on does each step below in the right order, starting with turning off the old workflow. Roll back undoes it.", target: { text: "What Turn on does", up: CARD } },
  { title: "Follow its runs", body: "Runs shows each run from start to finish, across every part.", target: { sel: 'main [data-slot="tabs-list"]' } },
]

const SIMPLE: TourStep[] = [
  { title: "Read it top to bottom", body: "What starts it, then each step in order. Nothing here is editable until you press Edit canvas.", target: { sel: "main h1", parents: 2 } },
  { title: "Change it", body: "Edit canvas opens the same steps for editing.", target: { text: "Edit canvas", tag: "button" } },
]

const GENERIC: TourStep[] = [
  { title: "This page", body: "The title and description say what it's for. Press Explain this page for a plain-language summary.", target: { sel: "main h1", parents: 1 } },
]

export function tourFor(path: string): TourStep[] {
  if (TOURS[path]) return TOURS[path]
  if (path.startsWith("/agents/") && path !== "/agents/new") return AGENT
  if (path.startsWith("/workflows/")) {
    const id = path.split("/")[2]
    return MULTI_FLOWS.some((m) => m.id === id) ? MULTI : SIMPLE
  }
  return GENERIC
}
