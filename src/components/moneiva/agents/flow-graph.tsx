"use client"

import { useState } from "react"
import {
  Bot,
  BrainCircuit,
  Code2,
  Globe,
  Lock,
  ChevronRight,
  CircleStop,
  Clock,
  CornerDownRight,
  Database,
  DatabaseZap,
  GitFork,
  Hourglass,
  Inbox,
  Mail,
  Plus,
  Repeat,
  Split,
  Trash2,
  Variable,
  X,
  Zap,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { INTERNAL_TYPES, NODE_TYPES, outputsOf, subOf, typeName, type Branch, type Cond, type FNode, type NodeType } from "@/lib/moneiva/flow-nodes"
import { CAN, ENGINE_AGENTS, MODELS, useRole } from "@/lib/moneiva/roles"
import type { Part } from "@/lib/moneiva/workflow-parts-data"

// ---------- look ----------
const LOOK: Record<NodeType, { icon: React.ElementType; tone: string }> = {
  trigger: { icon: Zap, tone: "bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900" },
  agent: { icon: Bot, tone: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200" },
  decision: { icon: GitFork, tone: "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-200" },
  switch: { icon: Split, tone: "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-200" },
  lookup: { icon: Database, tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" },
  update: { icon: DatabaseZap, tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" },
  loop: { icon: Repeat, tone: "bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-200" },
  set: { icon: Variable, tone: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200" },
  email: { icon: Mail, tone: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200" },
  wait: { icon: Hourglass, tone: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200" },
  needs: { icon: Inbox, tone: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200" },
  startPart: { icon: CornerDownRight, tone: "bg-indigo-600 text-white" },
  end: { icon: CircleStop, tone: "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400" },
  memory: { icon: BrainCircuit, tone: "bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900" },
  api: { icon: Globe, tone: "bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900" },
  code: { icon: Code2, tone: "bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900" },
}

const ENGINE_NAMES = ENGINE_AGENTS.map((e) => e.name)
/** Steps only the Moneiva team sets up: technical step types, or an AI step that runs on one of Moneiva's own agents. */
export const isInternal = (n: FNode) => INTERNAL_TYPES.includes(n.type) || ENGINE_NAMES.includes(String(n.cfg.agent ?? ""))

function TeamTag() {
  const role = useRole()
  return (
    <span className="absolute -top-2 right-2 inline-flex items-center gap-1 rounded-md bg-zinc-800 px-1.5 py-0.5 text-[9.5px] font-semibold tracking-wide text-white uppercase dark:bg-zinc-200 dark:text-zinc-900">
      <Lock className="size-2.5" /> {role === "internal" ? "Team only" : "Set up by Moneiva"}
    </span>
  )
}

/** What's missing before a step can run. Shown on the step as an amber pill. */
export function warnOf(n: FNode): string | null {
  const c = n.cfg
  const empty = (k: string) => !c[k] || (Array.isArray(c[k]) && !(c[k] as unknown[]).length)
  if (n.warn) return n.warn
  if (n.type === "agent" && empty("agent")) return "Pick an agent"
  if ((n.type === "lookup" || n.type === "update") && empty("action")) return n.type === "lookup" ? "Pick what to look up" : "Pick what to save"
  if (n.type === "email" && empty("to")) return "Add who it goes to"
  if (n.type === "startPart" && empty("part")) return "Pick a part"
  if (n.type === "switch" && empty("field")) return "Pick a field"
  if (n.type === "set" && empty("name")) return "Name the variable"
  if (n.type === "decision" && !((c.conds as Cond[] | undefined)?.[0]?.v)) return "Add a condition"
  if (n.type === "loop" && empty("items")) return "Pick the list"
  return null
}

// ---------- tree helpers (a list is "root" or a branch id) ----------
export function mapList(nodes: FNode[], list: string, fn: (l: FNode[]) => FNode[]): FNode[] {
  if (list === "root") return fn(nodes)
  return nodes.map((n) => (n.branches ? { ...n, branches: n.branches.map((b) => (b.id === list ? { ...b, nodes: fn(b.nodes) } : { ...b, nodes: mapList(b.nodes, list, fn) })) } : n))
}
export function mapNode(nodes: FNode[], id: string, fn: (n: FNode) => FNode | null): FNode[] {
  return nodes.flatMap((n) => {
    if (n.id === id) {
      const r = fn(n)
      return r ? [r] : []
    }
    return [n.branches ? { ...n, branches: n.branches.map((b) => ({ ...b, nodes: mapNode(b.nodes, id, fn) })) } : n]
  })
}
/** The steps on the path to a node, in order: these are the ones whose results it can use. */
export function pathTo(nodes: FNode[], id: string): FNode[] | null {
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i]
    if (n.id === id) return nodes.slice(0, i)
    for (const b of n.branches ?? []) {
      const r = pathTo(b.nodes, id)
      if (r) return [...nodes.slice(0, i + 1), ...r]
    }
  }
  return null
}
export function findNode(nodes: FNode[], id: string): FNode | undefined {
  for (const n of nodes) {
    if (n.id === id) return n
    for (const b of n.branches ?? []) {
      const r = findNode(b.nodes, id)
      if (r) return r
    }
  }
}

let made = 0
/** A new step of a type, with what it needs left blank so it shows "needs setup". */
export function newNode(type: NodeType, rest: FNode[], key: string): { node: FNode; keepRest: boolean } {
  made += 1
  const id = `${key}-new${made}`
  const b = (label: string, nodes: FNode[], value?: string): Branch => ({ id: `${id}-${label}`, label, value, nodes })
  const label = NODE_TYPES.find((t) => t.type === type)?.name ?? "New step"
  switch (type) {
    case "decision":
      return { node: { id, type, label: "New decision?", cfg: { conds: [{ v: "", op: "is", val: "" }] }, branches: [b("Yes", rest), b("No", [])] }, keepRest: false }
    case "switch":
      return { node: { id, type, label: "New switch", cfg: { field: [] }, branches: [b("Case 1", rest, ""), b("Default", [])] }, keepRest: false }
    case "agent":
      return { node: { id, type, label: "New AI step", cfg: { agent: "", ask: "", outputs: ["Result"] } }, keepRest: true }
    case "end":
      return { node: { id, type, label: "End", cfg: {} }, keepRest: true }
    default:
      return { node: { id, type, label, cfg: {} }, keepRest: true }
  }
}

// ---------- the graph ----------
type GraphProps = {
  nodes: FNode[]
  parts: Part[]
  editing: boolean
  selected?: string | null
  onSelect: (id: string) => void
  onInsert: (list: string, index: number, type: NodeType) => void
}

/** A part's steps, top to bottom. Decisions and switches split into side-by-side paths. */
export function PartGraph(props: GraphProps) {
  return (
    <div className="flex flex-col items-center px-4 pt-1 pb-3">
      <Seq {...props} list="root" items={props.nodes} />
    </div>
  )
}

function Seq({ items, list, ...props }: GraphProps & { items: FNode[]; list: string }) {
  return (
    <div className="flex flex-col items-center">
      {items.map((n, i) => (
        <div key={n.id} className="flex flex-col items-center">
          {i > 0 ? <Joint editing={props.editing} onAdd={(t) => props.onInsert(list, i, t)} /> : null}
          <NodeCard n={n} parts={props.parts} selected={props.selected === n.id} onClick={() => props.onSelect(n.id)} />
          {n.branches ? (
            <>
              <span aria-hidden className="h-4 w-0.5 bg-zinc-300 dark:bg-zinc-600" />
              <div className="flex items-start">
                {n.branches.map((b, bi) => (
                  <div key={b.id} className="relative flex flex-col items-center px-3">
                    {n.branches!.length > 1 ? (
                      <span
                        aria-hidden
                        className={cn("absolute top-0 h-0.5 bg-zinc-300 dark:bg-zinc-600", bi === 0 ? "right-0 left-1/2" : bi === n.branches!.length - 1 ? "right-1/2 left-0" : "inset-x-0")}
                      />
                    ) : null}
                    <span aria-hidden className="h-3 w-0.5 bg-zinc-300 dark:bg-zinc-600" />
                    <span
                      className={cn(
                        "rounded-md border bg-background px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
                        b.label === "Yes" && "border-green-300 text-green-800 dark:border-green-800 dark:text-green-300",
                        b.label === "No" && "border-red-300 text-red-800 dark:border-red-900 dark:text-red-300",
                        b.label === "Default" && "text-muted-foreground"
                      )}
                    >
                      {b.label}
                    </span>
                    {b.nodes.length ? (
                      <Joint editing={props.editing} onAdd={(t) => props.onInsert(b.id, 0, t)} />
                    ) : props.editing ? (
                      <Joint editing onAdd={(t) => props.onInsert(b.id, 0, t)} last />
                    ) : (
                      <>
                        <span aria-hidden className="h-3 w-0.5 bg-zinc-300 dark:bg-zinc-600" />
                        <span className="text-[11px] text-muted-foreground">Carries on</span>
                      </>
                    )}
                    <Seq {...props} list={b.id} items={b.nodes} />
                  </div>
                ))}
              </div>
            </>
          ) : null}
          {i === items.length - 1 && !n.branches && props.editing && n.type !== "end" && n.type !== "startPart" && n.type !== "needs" ? (
            <Joint editing onAdd={(t) => props.onInsert(list, i + 1, t)} last />
          ) : null}
        </div>
      ))}
    </div>
  )
}

function Joint({ editing, onAdd, last }: { editing: boolean; onAdd: (t: NodeType) => void; last?: boolean }) {
  const can = CAN[useRole()]
  if (!editing) return <span aria-hidden className="h-5 w-0.5 bg-zinc-300 dark:bg-zinc-600" />
  return (
    <div className="flex flex-col items-center">
      <span aria-hidden className="h-2 w-0.5 bg-zinc-300 dark:bg-zinc-600" />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Add a step here"
            className="grid size-5 place-items-center rounded-full border border-dashed border-blue-400 bg-white text-blue-700 hover:bg-blue-50 dark:bg-zinc-900"
          >
            <Plus className="size-3" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-64">
          <DropdownMenuLabel>Add a step</DropdownMenuLabel>
          {NODE_TYPES.filter((t) => !t.internal || can.internalSteps).map((t) => {
            const Icon = LOOK[t.type].icon
            return (
              <DropdownMenuItem key={t.type} onSelect={() => onAdd(t.type)} className="items-start">
                <span className={cn("mt-0.5 grid size-6 flex-none place-items-center rounded-md", LOOK[t.type].tone)}>
                  <Icon className="size-3.5" />
                </span>
                <span className="flex flex-col">
                  <span className="flex items-center gap-1.5 text-sm">
                    {t.name}
                    {t.internal ? <span className="rounded bg-zinc-800 px-1 text-[9.5px] font-semibold text-white uppercase dark:bg-zinc-200 dark:text-zinc-900">Team</span> : null}
                  </span>
                  <span className="text-xs text-muted-foreground">{t.hint}</span>
                </span>
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuContent>
      </DropdownMenu>
      {last ? null : <span aria-hidden className="h-2 w-0.5 bg-zinc-300 dark:bg-zinc-600" />}
    </div>
  )
}

function NodeCard({ n, parts, selected, onClick }: { n: FNode; parts: Part[]; selected: boolean; onClick: () => void }) {
  const { icon: Icon, tone } = LOOK[n.type]
  const warn = warnOf(n)
  const pill = warn ? <span className="mt-1.5 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-900 dark:bg-amber-950 dark:text-amber-200">{warn}</span> : null
  if (n.type === "decision")
    return (
      <div className="flex flex-col items-center">
        <button type="button" onClick={onClick} className="group relative h-[112px] w-[216px] cursor-pointer" aria-label={`Decision: ${n.label}`}>
          <span aria-hidden className={cn("absolute inset-0 [clip-path:polygon(50%_0,100%_50%,50%_100%,0_50%)]", selected ? "bg-blue-600" : warn ? "bg-amber-400" : "bg-zinc-300 group-hover:bg-blue-400 dark:bg-zinc-600")} />
          <span aria-hidden className="absolute inset-[2px] bg-card [clip-path:polygon(50%_0,100%_50%,50%_100%,0_50%)]" />
          <span className="relative flex h-full flex-col items-center justify-center gap-1 px-12 text-center">
            <GitFork className="size-3.5 text-orange-600" />
            <span className="line-clamp-3 text-[12.5px] leading-tight font-medium">{n.label}</span>
          </span>
        </button>
        {pill}
      </div>
    )
  if (n.type === "startPart") {
    const p = parts.find((x) => x.id === n.cfg.part)
    return (
      <div className="flex flex-col items-center">
        <button
          type="button"
          onClick={onClick}
          className={cn(
            "flex w-[220px] items-center gap-2.5 rounded-full border-2 border-indigo-300 bg-indigo-50 px-3 py-2 text-left transition hover:border-indigo-500 dark:border-indigo-800 dark:bg-indigo-950",
            selected && "border-blue-600 ring-2 ring-blue-600"
          )}
        >
          <span className="grid size-7 flex-none place-items-center rounded-full bg-indigo-600 text-xs font-semibold text-white">{p?.n ?? "?"}</span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-[13px] font-medium">{p ? `Start part ${p.n}: ${p.name}` : "Start a part"}</span>
            <span className="truncate text-[11px] text-muted-foreground">{n.cfg.how ? String(n.cfg.how) : "Hands this item to it"}</span>
          </span>
        </button>
        {pill}
      </div>
    )
  }
  return (
    <div className="flex flex-col items-center">
      <button
        type="button"
        onClick={onClick}
        data-trigger={n.type === "trigger" ? "" : undefined}
        className={cn(
          "relative flex w-[236px] items-center gap-2.5 rounded-xl border bg-card px-3 py-2.5 text-left shadow-xs transition hover:border-blue-400 hover:shadow-md",
          n.type === "trigger" && "border-zinc-400 dark:border-zinc-500",
          n.type === "end" && "w-auto rounded-full py-1.5 shadow-none",
          warn && "border-amber-400",
          selected && "border-blue-600 ring-2 ring-blue-600"
        )}
      >
        <span className={cn("grid size-8 flex-none place-items-center rounded-lg", tone, n.type === "end" && "size-6 rounded-full")}>
          <Icon className={n.type === "end" ? "size-3.5" : "size-4"} />
        </span>
        <span className="flex min-w-0 flex-col">
          {n.type === "trigger" ? <span className="text-[10.5px] font-semibold tracking-wide text-muted-foreground uppercase">Starts when</span> : null}
          <span className={cn("truncate text-[13px] leading-snug font-medium", n.type === "end" && "text-muted-foreground")}>{n.label}</span>
          {n.type !== "end" && n.type !== "trigger" ? <span className="truncate text-[11.5px] text-muted-foreground">{subOf(n, parts)}</span> : null}
        </span>
        {isInternal(n) ? <TeamTag /> : null}
      </button>
      {pill}
    </div>
  )
}

// ---------- the properties panel ----------
const AGENTS = ["Email and texts", "Inbound phone line", "Carrier check calls", "OS&D check calls"]
const OPS = ["is", "is not", "is empty", "is not empty", "contains", "is at least", "is after", "is before", "is within"]
const LOOKUPS = ["Get pickup by PRO", "Get pickup by number", "Get load by PRO", "Find pickups booked for today, not confirmed", "Find loads missing a BOL", "Get shipper contact"]
const UPDATES = ["Set pickup to Confirmed", "Cancel pickup", "Change pickup", "Save BOL to the load", "Add a note to the load", "Save call result to the pickup"]
const QUEUES = ["Pickups desk", "Your team", "Claims", "Billing"]
const WAITS = ["5 minutes", "15 minutes", "1 hour", "2 hours", "Until tomorrow 8 AM"]
const KPIS = ["None", "Pickup confirmed", "Pickup cancelled", "Pickup changed", "Sent to a person"]

/**
 * Step properties, docked beside the canvas. Every step type has its own settings, the same way today's editor does,
 * plus the variables earlier steps hand on, which you click to drop into the field you're in.
 */
export function StepPanel({
  node,
  before,
  parts,
  readOnly: viewOnly,
  onChange,
  onDelete,
  onClose,
}: {
  node: FNode
  before: FNode[]
  parts: Part[]
  readOnly: boolean
  onChange: (n: FNode) => void
  onDelete: () => void
  onClose: () => void
}) {
  const [focus, setFocus] = useState<string>("")
  const [kpiOpen, setKpiOpen] = useState(false)
  const can = CAN[useRole()]
  // A client can see a step the Moneiva team set up, but not change it.
  const locked = !can.internalAgents && isInternal(node)
  const readOnly = viewOnly || locked
  const c = node.cfg
  const set = (k: string, v: FNode["cfg"][string]) => onChange({ ...node, cfg: { ...c, [k]: v } })
  const str = (k: string) => (typeof c[k] === "string" ? (c[k] as string) : "")
  const vars = before.map((n) => ({ from: n.type === "trigger" ? "Trigger" : n.label || typeName(n.type), list: outputsOf(n) })).filter((g) => g.list.length)
  const allVars = vars.flatMap((g) => g.list)
  const conds = (c.conds as Cond[] | undefined) ?? []
  const insert = (v: string) => {
    if (readOnly) return
    const token = `{${v}}`
    if (focus.startsWith("cond:")) {
      const i = Number(focus.slice(5))
      set("conds", conds.map((x, j) => (j === i ? { ...x, val: `${x.val}${token}` } : x)))
    } else if (focus) set(focus, `${str(focus)}${str(focus) ? " " : ""}${token}`)
    else if (node.type === "switch") set("field", [v])
  }
  const text = (k: string, label: string, ph = "", area = false) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`f-${k}`}>{label}</Label>
      {area ? (
        <Textarea id={`f-${k}`} rows={3} placeholder={ph} value={str(k)} onFocus={() => setFocus(k)} onChange={(e) => set(k, e.target.value)} />
      ) : (
        <Input id={`f-${k}`} placeholder={ph} value={str(k)} onFocus={() => setFocus(k)} onChange={(e) => set(k, e.target.value)} />
      )}
    </div>
  )
  const pick = (k: string, label: string, opts: string[], ph = "Choose") => (
    <div className="flex flex-col gap-1.5">
      <Label>{label}</Label>
      <Select value={str(k) || undefined} onValueChange={(v) => set(k, v)}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder={ph} />
        </SelectTrigger>
        <SelectContent>
          {[...new Set([...(str(k) ? [str(k)] : []), ...opts])].map((o) => (
            <SelectItem key={o} value={o}>
              {o}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
  const chips = (k: string, label: string) => {
    const list = (c[k] as string[] | undefined) ?? []
    return (
      <div className="flex flex-col gap-1.5">
        <Label>{label}</Label>
        <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border px-2 py-1.5">
          {list.map((x) => (
            <span key={x} className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[12px] text-blue-800 dark:bg-indigo-950 dark:text-blue-200">
              {x}
              {readOnly ? null : (
                <button type="button" aria-label={`Remove ${x}`} onClick={() => set(k, list.filter((y) => y !== x))}>
                  <X className="size-3" />
                </button>
              )}
            </span>
          ))}
          {readOnly ? null : (
            <input
              aria-label={`Add to ${label}`}
              placeholder="Add, then Enter"
              className="min-w-[90px] flex-1 bg-transparent text-[12px] outline-none"
              onKeyDown={(e) => {
                const v = e.currentTarget.value.trim()
                if (e.key === "Enter" && v) {
                  set(k, [...list, v])
                  e.currentTarget.value = ""
                }
              }}
            />
          )}
        </div>
      </div>
    )
  }

  const cases = (node.branches ?? []).filter((b) => b.label !== "Default")
  const setBranches = (bs: Branch[]) => onChange({ ...node, branches: bs })

  return (
    <aside className="flex max-h-[calc(100vh-7rem)] flex-col overflow-hidden rounded-xl border bg-card shadow-sm" aria-label="Step properties">
      <div className="flex items-center gap-2 border-b px-4 py-3">
        <span className={cn("grid size-7 place-items-center rounded-md", LOOK[node.type].tone)}>{(() => {
          const I = LOOK[node.type].icon
          return <I className="size-3.5" />
        })()}</span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{typeName(node.type)}</span>
          <span className="truncate text-sm font-semibold">Step properties</span>
        </span>
        {!readOnly && node.type !== "trigger" ? (
          <Button size="icon" variant="ghost" aria-label="Delete this step" onClick={onDelete} className="text-red-600 hover:text-red-700">
            <Trash2 />
          </Button>
        ) : null}
        <Button size="icon" variant="ghost" aria-label="Close" onClick={onClose}>
          <X />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {locked ? (
          <p className="flex items-center gap-1.5 border-b bg-zinc-100 px-4 py-2 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
            <Lock className="size-3" /> Set up by the Moneiva team. Ask them if it needs to change.
          </p>
        ) : readOnly ? (
          <p className="border-b bg-muted/50 px-4 py-2 text-xs text-muted-foreground">Viewing. Press Edit canvas to change this step.</p>
        ) : null}
        <fieldset disabled={readOnly} className="flex flex-col gap-4 px-4 py-4">
          {node.type !== "startPart" ? (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="f-label">Label</Label>
              <Input id="f-label" value={node.label} onFocus={() => setFocus("")} onChange={(e) => onChange({ ...node, label: e.target.value })} />
            </div>
          ) : null}

          <span className="-mb-1 text-sm font-semibold">Configuration</span>

          {node.type === "trigger" ? (
            <>
              {pick("when", "Starts when", ["Every 15 minutes", "Every hour, 7 AM to 5 PM", "New email to pickups@example.test", "New email to service@example.test", "New load in Acme"])}
              <p className="text-xs text-muted-foreground">A part started by another part gets that part&rsquo;s item. Change who starts it on the step that starts it.</p>
            </>
          ) : null}

          {node.type === "agent" ? (
            <>
              {pick("agent", "Agent", can.internalAgents ? [...AGENTS, ...ENGINE_NAMES] : AGENTS, "Pick an agent")}
              {can.pickEngine ? (
                <div className="flex flex-col gap-3 rounded-lg border border-dashed border-zinc-300 bg-muted/40 p-3 dark:border-zinc-700">
                  <span className="flex items-center justify-between text-xs font-medium">
                    Runs on
                    <span className="rounded-md bg-zinc-800 px-1.5 py-0.5 text-[9.5px] font-semibold tracking-wide text-white uppercase dark:bg-zinc-200 dark:text-zinc-900">Team only</span>
                  </span>
                  {pick("engine", "AI agent underneath", ENGINE_NAMES, "Same as the agent's")}
                  {pick("model", "Model", MODELS, MODELS[0])}
                </div>
              ) : null}
              {text("ask", "What it should do", "Read the email and…", true)}
              {chips("outputs", "What it hands on")}
            </>
          ) : null}

          {node.type === "decision" ? (
            <>
              <div className="flex flex-col gap-2">
                <Label>Goes down Yes when</Label>
                {conds.map((x, i) => (
                  <div key={i} className="flex flex-col gap-1.5 rounded-lg border bg-muted/30 p-2.5">
                    {i > 0 ? <span className="text-[11px] font-semibold text-muted-foreground uppercase">{str("join") || "And"}</span> : null}
                    <Select value={x.v || undefined} onValueChange={(v) => set("conds", conds.map((y, j) => (j === i ? { ...y, v } : y)))}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Pick a variable" />
                      </SelectTrigger>
                      <SelectContent>
                        {[...new Set([...(x.v ? [x.v] : []), ...allVars])].map((o) => (
                          <SelectItem key={o} value={o}>
                            {o}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <div className="flex gap-1.5">
                      <Select value={x.op} onValueChange={(op) => set("conds", conds.map((y, j) => (j === i ? { ...y, op } : y)))}>
                        <SelectTrigger className="w-[130px] flex-none">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {OPS.map((o) => (
                            <SelectItem key={o} value={o}>
                              {o}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {x.op.includes("empty") ? null : (
                        <Input aria-label="Value" placeholder="Value" value={x.val} onFocus={() => setFocus(`cond:${i}`)} onChange={(e) => set("conds", conds.map((y, j) => (j === i ? { ...y, val: e.target.value } : y)))} />
                      )}
                      {!readOnly && conds.length > 1 ? (
                        <Button size="icon" variant="ghost" aria-label="Remove condition" onClick={() => set("conds", conds.filter((_, j) => j !== i))}>
                          <X />
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))}
                {readOnly ? null : (
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => set("conds", [...conds, { v: "", op: "is", val: "" }])}>
                      <Plus /> Add condition
                    </Button>
                    {conds.length > 1 ? (
                      <Select value={str("join") || "And"} onValueChange={(v) => set("join", v)}>
                        <SelectTrigger size="sm" className="w-[150px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="And">All must be true</SelectItem>
                          <SelectItem value="Or">Any can be true</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : null}
                  </div>
                )}
              </div>
              <p className="rounded-md bg-muted/50 px-3 py-2 text-xs text-muted-foreground">Yes and No each get their own path on the canvas.</p>
            </>
          ) : null}

          {node.type === "switch" ? (
            <>
              <div className="flex flex-col gap-1.5">
                <Label>Field</Label>
                <Select value={((c.field as string[]) ?? [])[0] || undefined} onValueChange={(v) => set("field", [v])}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Pick a field, or click a variable below" />
                  </SelectTrigger>
                  <SelectContent>
                    {[...new Set([...((c.field as string[]) ?? []), ...allVars])].map((o) => (
                      <SelectItem key={o} value={o}>
                        {o}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between">
                <Label>Cases</Label>
                {readOnly ? null : (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      const all = node.branches ?? []
                      const def = all.filter((b) => b.label === "Default")
                      setBranches([...cases, { id: `${node.id}-c${all.length + 1}-${cases.length}`, label: `Case ${cases.length + 1}`, value: "", nodes: [] }, ...def])
                    }}
                  >
                    <Plus /> Add case
                  </Button>
                )}
              </div>
              {cases.map((b) => (
                <div key={b.id} className="flex items-start gap-2 border-b pb-3">
                  <div className="flex flex-1 flex-col gap-1.5">
                    <Label className="text-xs text-muted-foreground">Value</Label>
                    <Input aria-label="Case value" value={b.value ?? ""} onChange={(e) => setBranches((node.branches ?? []).map((x) => (x.id === b.id ? { ...x, value: e.target.value } : x)))} />
                    <Label className="text-xs text-muted-foreground">Label (optional)</Label>
                    <Input aria-label="Case label" value={b.label} onChange={(e) => setBranches((node.branches ?? []).map((x) => (x.id === b.id ? { ...x, label: e.target.value } : x)))} />
                  </div>
                  {readOnly ? null : (
                    <Button size="icon" variant="ghost" aria-label={`Remove case ${b.label}`} className="mt-5" onClick={() => setBranches((node.branches ?? []).filter((x) => x.id !== b.id))}>
                      <X />
                    </Button>
                  )}
                </div>
              ))}
              <p className="rounded-md bg-muted/50 px-3 py-2 text-xs text-muted-foreground">A default path is always there for values that don&rsquo;t match any case.</p>
            </>
          ) : null}

          {node.type === "lookup" ? (
            <>
              {pick("action", "Look up", LOOKUPS, "Pick what to look up")}
              {text("input", "Using", "{PRO number}")}
              {chips("outputs", "Fields it hands on")}
            </>
          ) : null}
          {node.type === "update" ? (
            <>
              {pick("action", "Save to Acme", UPDATES, "Pick what to save")}
              {text("input", "For", "{Pickup number}")}
            </>
          ) : null}
          {node.type === "loop" ? (
            <>
              {pick("items", "For each item in", allVars, "Pick the list")}
              {text("each", "Call each one", "load")}
              {chips("fields", "Fields of each item")}
              <p className="rounded-md bg-muted/50 px-3 py-2 text-xs text-muted-foreground">The steps below run once for every item, one at a time.</p>
            </>
          ) : null}
          {node.type === "set" ? (
            <>
              {text("name", "Variable name", "Duplicate cancel")}
              {text("value", "Value", "Yes")}
            </>
          ) : null}
          {node.type === "email" ? (
            <>
              {pick("writer", "Written by", ["Email and texts", "This text, as is"])}
              {text("to", "To", "{Sender}")}
              {text("subject", "Subject")}
              {text("body", str("writer") === "Email and texts" ? "What it should say (the agent writes it)" : "Message", "", true)}
            </>
          ) : null}
          {node.type === "wait" ? pick("for", "Wait for", WAITS) : null}
          {node.type === "needs" ? (
            <>
              {pick("queue", "Send to", QUEUES)}
              {text("note", "Note for the person", "What should they check?", true)}
            </>
          ) : null}
          {node.type === "memory" ? (
            <>
              {text("query", "Search for", "{Sender}")}
              {chips("outputs", "What it hands on")}
            </>
          ) : null}
          {node.type === "api" ? (
            <>
              {pick("method", "Method", ["GET", "POST", "PUT"])}
              {text("url", "URL", "https://…")}
              {pick("auth", "Sign in with", ["Saved connection: Carrier API", "API key in Config / Secrets", "None"], "Choose")}
              {chips("outputs", "Fields it hands on")}
            </>
          ) : null}
          {node.type === "code" ? (
            <>
              {text("script", "Script", "return { total: items.length }", true)}
              {chips("outputs", "What it hands on")}
            </>
          ) : null}
          {node.type === "startPart" ? (
            <>
              <div className="flex flex-col gap-1.5">
                <Label>Start part</Label>
                <Select value={str("part") || undefined} onValueChange={(v) => set("part", v)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Pick a part" />
                  </SelectTrigger>
                  <SelectContent>
                    {parts.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        Part {p.n}: {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {text("how", "How often", "once per load")}
              <p className="rounded-md bg-muted/50 px-3 py-2 text-xs text-muted-foreground">That part gets this item and runs its own steps. On the canvas it shows as Started by this part.</p>
            </>
          ) : null}
          {node.type === "end" ? <p className="text-xs text-muted-foreground">This path stops here. Nothing else runs for this item.</p> : null}

          {can.runSettings && !["trigger", "end", "startPart", "decision", "switch"].includes(node.type) ? (
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-dashed border-zinc-300 p-3 dark:border-zinc-700">
              <span className="col-span-2 flex items-center justify-between text-xs font-medium">
                Run settings
                <span className="rounded-md bg-zinc-800 px-1.5 py-0.5 text-[9.5px] font-semibold tracking-wide text-white uppercase dark:bg-zinc-200 dark:text-zinc-900">Team only</span>
              </span>
              {pick("retries", "Retries", ["None", "1", "2", "3"], "2")}
              {pick("timeout", "Give up after", ["30 seconds", "2 minutes", "10 minutes"], "2 minutes")}
            </div>
          ) : null}
          {node.type !== "trigger" && node.type !== "end" ? (
            <div className="rounded-lg border">
              <button type="button" onClick={() => setKpiOpen((o) => !o)} className="flex w-full items-center justify-between px-3 py-2.5 text-sm font-medium">
                KPI event
                <span className="flex items-center gap-1 text-xs font-normal text-muted-foreground">
                  {str("kpi") && str("kpi") !== "None" ? str("kpi") : "None"}
                  <ChevronRight className={cn("size-4 transition", kpiOpen && "rotate-90")} />
                </span>
              </button>
              {kpiOpen ? <div className="border-t px-3 py-3">{pick("kpi", "Count this step as", KPIS)}</div> : null}
            </div>
          ) : null}
        </fieldset>

        {vars.length && node.type !== "trigger" ? (
          <div className="flex flex-col gap-2.5 border-t px-4 py-4">
            <span className="text-sm font-semibold">Variables</span>
            <span className="-mt-1.5 text-xs text-muted-foreground">From the steps before this one. Click one to put it in the field you&rsquo;re in.</span>
            {vars.map((g, gi) => (
              <div key={`${g.from}-${gi}`} className="flex flex-col gap-1.5">
                <span className="text-[10.5px] font-semibold tracking-wide text-muted-foreground uppercase">{g.from}</span>
                <div className="flex flex-wrap gap-1.5">
                  {g.list.map((v) => (
                    <button
                      key={v}
                      type="button"
                      disabled={readOnly}
                      onClick={() => insert(v)}
                      className="rounded-md border bg-background px-2 py-0.5 text-[12px] transition enabled:hover:border-blue-500 enabled:hover:text-blue-700 disabled:cursor-default"
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>
      {node.type === "trigger" || readOnly ? null : (
        <div className="flex items-center gap-1.5 border-t px-4 py-2 text-[11px] text-muted-foreground">
          <Clock className="size-3" /> Changes are a draft until you publish.
        </div>
      )}
    </aside>
  )
}

/** Deletes a step. A decision or switch keeps its first path's steps in its place, so nothing below is lost by surprise. */
export function removeNode(nodes: FNode[], id: string): FNode[] {
  return nodes.flatMap((n) => {
    if (n.id === id) return n.branches ? (n.branches[0]?.nodes ?? []) : []
    return [n.branches ? { ...n, branches: n.branches.map((b) => ({ ...b, nodes: removeNode(b.nodes, id) })) } : n]
  })
}
