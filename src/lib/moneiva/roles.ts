"use client"

import { useSyncExternalStore } from "react"

/**
 * Who is using the app: someone on the Moneiva team (internal) or a client's user (external).
 * Everything that differs between them is decided by CAN below, so the split is easy to change.
 * Jake, Dec 21: both build with AI and templates; internal building goes deeper (which AI agent
 * runs underneath, models, steps clients never see). More detail expected after a client meeting.
 */
export type Role = "internal" | "external"

export const ROLE_LABEL: Record<Role, string> = { internal: "Moneiva team", external: "Client user" }
export const ROLE_HINT: Record<Role, string> = {
  internal: "Builds and tunes everything, including the AI underneath",
  external: "Builds with AI and templates",
}

export const CAN: Record<Role, {
  /** Pick the AI agent and model that run underneath an agent or an AI step. */
  pickEngine: boolean
  /** See and use Moneiva's own AI agents in workflow steps. */
  internalAgents: boolean
  /** Add the technical step types (call an API, run a script, search memory). */
  internalSteps: boolean
  /** New workflow: start from a blank canvas. */
  scratch: boolean
  /** New workflow: combine workflows you already have. */
  combine: boolean
  /** Retries, timeouts and other run settings on each step. */
  runSettings: boolean
}> = {
  internal: { pickEngine: true, internalAgents: true, internalSteps: true, scratch: true, combine: true, runSettings: true },
  external: { pickEngine: false, internalAgents: false, internalSteps: false, scratch: false, combine: false, runSettings: false },
}

/** Moneiva's own AI agents. Clients never see these; they run under the agents clients do see. */
export const ENGINE_AGENTS = [
  { name: "Email reader", for: "email", sub: "Reads and answers email threads" },
  { name: "Voice S2S", for: "call", sub: "Speech to speech for phone calls" },
  { name: "Document reader", for: "files", sub: "Reads BOLs, PODs and rate sheets" },
  { name: "Load matcher", for: "any", sub: "Matches a message to loads in the TMS" },
  { name: "Classifier", for: "any", sub: "Sorts a message into a situation" },
]
export const MODELS = ["Moneiva default", "Fast (cheaper, simpler jobs)", "Deep (slower, harder jobs)"]

const KEY = "moneiva-role"
const EVENT = "moneiva-role"

export function setRole(r: Role) {
  localStorage.setItem(KEY, r)
  window.dispatchEvent(new Event(EVENT))
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb)
  window.addEventListener("storage", cb)
  return () => {
    window.removeEventListener(EVENT, cb)
    window.removeEventListener("storage", cb)
  }
}

/** The current view. Internal by default, the same as before the switch existed. */
export function useRole(): Role {
  return useSyncExternalStore(
    subscribe,
    () => (localStorage.getItem(KEY) === "external" ? "external" : "internal"),
    () => "internal"
  )
}
