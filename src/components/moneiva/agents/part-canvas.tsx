"use client"

import Link from "next/link"
import { useRef, useState } from "react"
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronUp, Pencil, Plus, Trash2, X } from "lucide-react"
import { toast } from "sonner"

import { PageHeader } from "@/components/moneiva/page-header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { STEP_COLOR } from "@/lib/moneiva/agents-extra-data"
import type { MultiFlow, Part } from "@/lib/moneiva/workflow-parts-data"
import { cn } from "@/lib/utils"

import { CanvasSurface, StepCard } from "./canvas"

/**
 * One part of a workflow with parts, on its own canvas: what starts it, its steps, and what happens when it's done.
 * The whole workflow stays a read-only map; each part is edited here, one at a time, with a strip to move between parts.
 */

type Kind = "Agent" | "Action" | "Check" | "Approval" | "Record"
type PStep = { id: string; kind: Kind; title: string; sub: string }
type Conn = { type: "starts" | "hands"; to: string; text: string }

const KINDS: { kind: Kind; sub: string }[] = [
  { kind: "Agent", sub: "An AI agent does this step" },
  { kind: "Action", sub: "Moneiva does this step" },
  { kind: "Check", sub: "Goes on only when this is true" },
  { kind: "Approval", sub: "Waits in Needs you for a person" },
  { kind: "Record", sub: "Saves to Acme or a list" },
]
const SUB = Object.fromEntries(KINDS.map((k) => [k.kind, k.sub])) as Record<Kind, string>
const AGENTS = ["Email and texts", "Carrier check calls", "OS&D check calls", "The Operator"]
const SCHEDULES = ["Every 15 minutes", "Every hour", "Every 2 hours", "Every day at 7 AM"]
const EVENTS = ["New email to service@example.test", "New load in Acme", "New file in the OS&D folder"]

/** The data keeps steps as plain sentences; give each one a kind so the canvas reads like a real builder. */
function kindOf(t: string): Kind {
  if (AGENTS.some((a) => t.includes(a))) return "Agent"
  if (/^(If|Skip|After|Only)/.test(t)) return "Check"
  if (/Needs you/.test(t)) return "Approval"
  if (/^(Save|Book)/.test(t)) return "Record"
  return "Action"
}
const toSteps = (p: Part): PStep[] => p.steps.slice(1).map((t, i) => ({ id: `${p.id}-${i}`, kind: kindOf(t), title: t, sub: SUB[kindOf(t)] }))

type Sel = { type: "start" } | { type: "step"; id: string } | { type: "end" } | null

export function PartCanvas({ flow, part, startEditing }: { flow: MultiFlow; part: Part; startEditing?: boolean }) {
  const parts = flow.parts
  const idx = parts.findIndex((p) => p.id === part.id)
  const prev = parts[idx - 1]
  const next = parts[idx + 1]
  const byId = (id: string) => parts.find((p) => p.id === id)
  const caller = part.start.kind === "called" ? byId(part.start.by) : undefined

  const [editing, setEditing] = useState(!!startEditing)
  const [name, setName] = useState(part.name)
  const [steps, setSteps] = useState<PStep[]>(toSteps(part))
  const [startKind, setStartKind] = useState(part.start.kind)
  const [startText, setStartText] = useState(part.start.text)
  const [links, setLinks] = useState<Conn[]>([
    ...(part.calls ?? []).map((c) => ({ type: "starts" as const, to: c.id, text: c.how })),
    ...(part.feeds ? [{ type: "hands" as const, to: part.feeds.id, text: part.feeds.what }] : []),
  ])
  const [sel, setSel] = useState<Sel>(null)
  const [dirty, setDirty] = useState(false)
  const touch = () => setDirty(true)
  const seq = useRef(0)

  const reset = () => {
    setName(part.name)
    setSteps(toSteps(part))
    setStartKind(part.start.kind)
    setStartText(part.start.text)
    setLinks([
      ...(part.calls ?? []).map((c) => ({ type: "starts" as const, to: c.id, text: c.how })),
      ...(part.feeds ? [{ type: "hands" as const, to: part.feeds.id, text: part.feeds.what }] : []),
    ])
    setDirty(false)
    setSel(null)
  }

  const addAt = (i: number) => {
    seq.current += 1
    const s: PStep = { id: `new-${seq.current}`, kind: "Action", title: "New step", sub: SUB.Action }
    setSteps((all) => [...all.slice(0, i), s, ...all.slice(i)])
    setSel({ type: "step", id: s.id })
    touch()
  }
  const patch = (id: string, p: Partial<PStep>) => {
    setSteps((all) => all.map((s) => (s.id === id ? { ...s, ...p, sub: p.kind ? SUB[p.kind] : s.sub } : s)))
    touch()
  }
  const move = (id: string, d: -1 | 1) => {
    setSteps((all) => {
      const i = all.findIndex((s) => s.id === id)
      const j = i + d
      if (j < 0 || j >= all.length) return all
      const c = [...all]
      ;[c[i], c[j]] = [c[j], c[i]]
      return c
    })
    touch()
  }

  const startLabel =
    startKind === "called" ? `Started by part ${caller?.n ?? "?"}${caller ? `, ${caller.name}` : ""}` : startText
  const startSub =
    startKind === "schedule" ? "On a schedule" : startKind === "event" ? "When something happens" : caller?.calls?.find((c) => c.id === part.id)?.how ?? "When another part starts it"
  const partHref = (p: Part) => `/workflows/${flow.id}/parts/${p.id}${editing ? "?edit=1" : ""}`
  const line = <span aria-hidden className="h-6 w-0.5 bg-zinc-300 dark:bg-zinc-700" />
  const plus = (i: number) =>
    editing ? (
      <div className="flex flex-col items-center">
        <span aria-hidden className="h-3 w-0.5 bg-zinc-300 dark:bg-zinc-700" />
        <button
          type="button"
          aria-label={`Add a step here`}
          onClick={() => addAt(i)}
          className="grid size-6 place-items-center rounded-full border border-dashed border-blue-400 bg-white text-blue-700 hover:bg-blue-50 dark:bg-zinc-900"
        >
          <Plus className="size-3.5" />
        </button>
        <span aria-hidden className="h-3 w-0.5 bg-zinc-300 dark:bg-zinc-700" />
      </div>
    ) : (
      line
    )
  const selStep = sel?.type === "step" ? steps.find((s) => s.id === sel.id) : undefined

  return (
    <>
      <PageHeader
        crumbs={[{ label: "Workflows", href: "/workflows" }, { label: flow.name, href: `/workflows/${flow.id}` }, { label: `Part ${part.n}` }]}
        title={`Part ${part.n}: ${name}`}
        description={`${part.does}. One of ${parts.length} parts of ${flow.name}.`}
        actions={
          editing ? (
            <>
              <Button
                variant="ghost"
                onClick={() => {
                  reset()
                  setEditing(false)
                }}
              >
                Discard
              </Button>
              <Button
                onClick={() => {
                  setEditing(false)
                  setSel(null)
                  if (dirty) toast.success(`Part ${part.n} saved`, { description: `${flow.name} uses it from the next run.` })
                  setDirty(false)
                }}
              >
                <Check /> {dirty ? "Save part" : "Done"}
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" asChild>
                <Link href={`/workflows/${flow.id}`}>See the whole workflow</Link>
              </Button>
              <Button onClick={() => setEditing(true)}>
                <Pencil /> Edit this part
              </Button>
            </>
          )
        }
      />

      {/* Every part of this workflow, in order. The one you're on is filled in. */}
      <nav aria-label="Parts" data-tour-id="parts-strip" className="flex items-center gap-1 overflow-x-auto pb-1">
        {parts.map((p, i) => (
          <span key={p.id} className="flex shrink-0 items-center gap-1">
            {i ? <ArrowRight aria-hidden className="size-3.5 text-muted-foreground" /> : null}
            <Link
              href={partHref(p)}
              aria-current={p.id === part.id ? "page" : undefined}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors",
                p.id === part.id ? "border-blue-600 bg-blue-600 font-medium text-white" : "bg-card hover:bg-muted"
              )}
            >
              <span className={cn("grid size-5 place-items-center rounded-full text-[11px] font-semibold", p.id === part.id ? "bg-white/20" : "bg-muted")}>{p.n}</span>
              <span className="max-w-[180px] truncate">{p.id === part.id ? name : p.name}</span>
            </Link>
          </span>
        ))}
      </nav>

      {editing ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
          <Pencil className="size-4 flex-none" />
          <span>
            <b className="font-medium">Editing part {part.n}.</b> Click what starts it, any step, or what happens when it&apos;s done. Use + to add a step. The other parts don&apos;t change.
          </span>
        </div>
      ) : null}

      <div className={cn("grid grid-cols-1 gap-4", editing && "lg:grid-cols-[minmax(0,1fr)_360px]")}>
        <CanvasSurface>
          <StepCard
            n="▶"
            kind="Starts when"
            title={startLabel}
            sub={startSub}
            selected={sel?.type === "start"}
            onClick={editing ? () => setSel({ type: "start" }) : undefined}
          />
          {plus(0)}
          {steps.map((s, i) => (
            <div key={s.id} className="flex flex-col items-center">
              <StepCard
                n={String(i + 1)}
                kind={s.kind}
                title={s.title}
                sub={s.sub}
                isNew={s.id.startsWith("new-")}
                selected={sel?.type === "step" && sel.id === s.id}
                onClick={editing ? () => setSel({ type: "step", id: s.id }) : undefined}
              />
              {plus(i + 1)}
            </div>
          ))}
          <StepCard
            n="■"
            kind="When it's done"
            color="#0f766e"
            title={
              links.length
                ? links.map((l) => `${l.type === "starts" ? "Starts" : "Hands results to"} part ${byId(l.to)?.n}`).join(" · ")
                : "Ends here"
            }
            sub={links.length ? links.map((l) => `${byId(l.to)?.name}: ${l.text}`).join(" · ") : "Nothing runs after this part"}
            selected={sel?.type === "end"}
            onClick={editing ? () => setSel({ type: "end" }) : undefined}
          />
          {!editing && links.length ? (
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {links.map((l) => (
                <Link key={l.to} href={partHref(byId(l.to)!)} className="text-[13px] font-medium text-blue-700 hover:underline dark:text-blue-300">
                  Open part {byId(l.to)?.n} →
                </Link>
              ))}
            </div>
          ) : null}
        </CanvasSurface>

        {editing ? (
          <Card className="gap-4 self-start px-5 py-4" data-tour-panel>
            {!sel ? (
              <div className="flex flex-col gap-3 text-sm">
                <span className="font-semibold">Part {part.n}</span>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="part-name">Name</Label>
                  <Input
                    id="part-name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value)
                      touch()
                    }}
                  />
                </div>
                <p className="text-muted-foreground">Click a step on the canvas to change it, or use + to add one.</p>
              </div>
            ) : null}

            {sel?.type === "start" ? (
              <div className="flex flex-col gap-3 text-sm">
                <PanelTitle title="What starts it" onClose={() => setSel(null)} />
                <div className="flex flex-col gap-1.5">
                  <Label>Starts</Label>
                  <Select
                    value={startKind}
                    onValueChange={(v) => {
                      setStartKind(v as Part["start"]["kind"])
                      setStartText(v === "schedule" ? SCHEDULES[1] : v === "event" ? EVENTS[0] : part.start.text)
                      touch()
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="schedule">On a schedule</SelectItem>
                      <SelectItem value="event">When something happens</SelectItem>
                      <SelectItem value="called">When another part starts it</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {startKind !== "called" ? (
                  <div className="flex flex-col gap-1.5">
                    <Label>{startKind === "schedule" ? "How often" : "What happens"}</Label>
                    <Select
                      value={startText}
                      onValueChange={(v) => {
                        setStartText(v)
                        touch()
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(startKind === "schedule" ? SCHEDULES : EVENTS).map((x) => (
                          <SelectItem key={x} value={x}>
                            {x}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <p className="text-muted-foreground">
                    {caller ? `Part ${caller.n}, ${caller.name}, starts it.` : "Pick which part starts it on that part's canvas, under When it's done."}
                  </p>
                )}
              </div>
            ) : null}

            {selStep ? (
              <div className="flex flex-col gap-3 text-sm">
                <PanelTitle title={`Step ${steps.indexOf(selStep) + 1}`} onClose={() => setSel(null)} />
                <div className="flex flex-col gap-1.5">
                  <Label>Kind of step</Label>
                  <Select value={selStep.kind} onValueChange={(v) => patch(selStep.id, { kind: v as Kind })}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {KINDS.map((k) => (
                        <SelectItem key={k.kind} value={k.kind}>
                          <span className="inline-block size-2 rounded-full" style={{ background: STEP_COLOR[k.kind] }} /> {k.kind} · {k.sub}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {selStep.kind === "Agent" ? (
                  <div className="flex flex-col gap-1.5">
                    <Label>Which agent</Label>
                    <Select
                      value={AGENTS.find((a) => selStep.title.includes(a)) ?? AGENTS[0]}
                      onValueChange={(v) => {
                        const cur = AGENTS.find((a) => selStep.title.includes(a))
                        patch(selStep.id, { title: cur ? selStep.title.replace(cur, v) : `${v} ${selStep.title.charAt(0).toLowerCase()}${selStep.title.slice(1)}` })
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {AGENTS.map((a) => (
                          <SelectItem key={a} value={a}>
                            {a}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : null}
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="step-title">What it does</Label>
                  <Input id="step-title" value={selStep.title} onChange={(e) => patch(selStep.id, { title: e.target.value })} />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => move(selStep.id, -1)} disabled={steps.indexOf(selStep) === 0}>
                    <ChevronUp /> Move up
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => move(selStep.id, 1)} disabled={steps.indexOf(selStep) === steps.length - 1}>
                    <ChevronDown /> Move down
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-red-700 hover:text-red-800"
                    onClick={() => {
                      setSteps((all) => all.filter((s) => s.id !== selStep.id))
                      setSel(null)
                      touch()
                    }}
                  >
                    <Trash2 /> Delete
                  </Button>
                </div>
              </div>
            ) : null}

            {sel?.type === "end" ? (
              <div className="flex flex-col gap-3 text-sm">
                <PanelTitle title="When it's done" onClose={() => setSel(null)} />
                <p className="text-muted-foreground">
                  <b className="font-medium text-foreground">Starts</b> runs another part right away.{" "}
                  <b className="font-medium text-foreground">Hands results to</b> leaves them for a part that runs on its own schedule.
                </p>
                {links.map((l, i) => (
                  <div key={i} className="flex flex-col gap-2 rounded-lg border p-3">
                    <div className="flex flex-col gap-2">
                      <Select
                        value={l.type}
                        onValueChange={(v) => {
                          setLinks((all) => all.map((x, j) => (j === i ? { ...x, type: v as Conn["type"] } : x)))
                          touch()
                        }}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="starts">Starts</SelectItem>
                          <SelectItem value="hands">Hands results to</SelectItem>
                        </SelectContent>
                      </Select>
                      <Select
                        value={l.to}
                        onValueChange={(v) => {
                          setLinks((all) => all.map((x, j) => (j === i ? { ...x, to: v } : x)))
                          touch()
                        }}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {parts
                            .filter((p) => p.id !== part.id)
                            .map((p) => (
                              <SelectItem key={p.id} value={p.id}>
                                Part {p.n}. {p.name}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Input
                      aria-label="How often, or what it hands on"
                      value={l.text}
                      onChange={(e) => {
                        setLinks((all) => all.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))
                        touch()
                      }}
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      className="self-start text-red-700"
                      onClick={() => {
                        setLinks((all) => all.filter((_, j) => j !== i))
                        touch()
                      }}
                    >
                      <Trash2 /> Remove
                    </Button>
                  </div>
                ))}
                <Button
                  size="sm"
                  variant="outline"
                  className="self-start"
                  onClick={() => {
                    setLinks((all) => [...all, { type: "starts", to: (next ?? parts.find((p) => p.id !== part.id))!.id, text: "once for each item" }])
                    touch()
                  }}
                >
                  <Plus /> Connect another part
                </Button>
              </div>
            ) : null}
          </Card>
        ) : null}
      </div>

      {/* Step through the parts in order, without going back to the map. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {prev ? (
          <Button variant="ghost" asChild>
            <Link href={partHref(prev)}>
              <ArrowLeft /> Part {prev.n}: {prev.name}
            </Link>
          </Button>
        ) : (
          <span />
        )}
        {next ? (
          <Button variant="outline" asChild>
            <Link href={partHref(next)}>
              Next part {next.n}: {next.name} <ArrowRight />
            </Link>
          </Button>
        ) : (
          <Button variant="outline" asChild>
            <Link href={`/workflows/${flow.id}`}>
              Last part. Back to the whole workflow <ArrowRight />
            </Link>
          </Button>
        )}
      </div>
    </>
  )
}

function PanelTitle({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <span className="font-semibold">{title}</span>
      <button type="button" aria-label="Close" onClick={onClose} className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted">
        <X className="size-4" />
      </button>
    </div>
  )
}
