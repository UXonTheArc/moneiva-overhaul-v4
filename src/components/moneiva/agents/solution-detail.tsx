"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { ArrowDown, ArrowRight, Bot, Check, Clock, CornerDownRight, Loader, Power, RotateCcw, Zap } from "lucide-react"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import { PageHeader } from "@/components/moneiva/page-header"
import { ToneBadge } from "@/components/moneiva/status"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { activityForAgent, agentsIn, type Part, type Solution } from "@/lib/moneiva/solutions-data"

type Step = { id: string; label: string; sub: string }
type Phase = "idle" | "running" | "done"

/**
 * A solution: several workflows that do one job together, shown and switched as one.
 * The map shows who starts whom (solid arrows) and who hands results to whom (dashed),
 * and the switch turns the scheduled parts on in the right order, with a one-click roll back.
 */
export function SolutionDetail({ s, focus }: { s: Solution; focus?: string }) {
  const [live, setLive] = useState(s.status === "live")
  const [oldLive, setOldLive] = useState(s.replaces?.status === "live")
  const [phase, setPhase] = useState<Phase>("idle")
  const [doneSteps, setDoneSteps] = useState(0)
  const [steps, setSteps] = useState<Step[]>([])
  const [open, setOpen] = useState<Part | null>(focus ? (s.parts.find((p) => p.id === focus) ?? null) : null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const byId = (id: string) => s.parts.find((p) => p.id === id)!
  const scheduled = s.turnOnOrder.map(byId)

  const onSteps: Step[] = [
    ...(s.replaces && oldLive ? [{ id: "old-off", label: `Turn off ${s.replaces.name}`, sub: "So loads aren't emailed twice" }] : []),
    ...scheduled.map((p) => ({ id: p.id, label: `Turn on ${p.n}. ${p.name}`, sub: startText(p) })),
  ]
  const backSteps: Step[] = [
    ...scheduled.map((p) => ({ id: p.id, label: `Turn off ${p.n}. ${p.name}`, sub: "Runs already started finish" })),
    ...(s.replaces ? [{ id: "old-on", label: `Turn ${s.replaces.name} back on`, sub: "Back to how it worked before" }] : []),
  ]
  const shownSteps = phase === "idle" ? (live ? backSteps : onSteps) : steps

  const run = (list: Step[], turningOn: boolean) => {
    setSteps(list)
    setPhase("running")
    setDoneSteps(0)
    list.forEach((_, i) => {
      timers.current.push(
        setTimeout(() => {
          setDoneSteps(i + 1)
          if (i === list.length - 1) {
            setLive(turningOn)
            if (s.replaces) setOldLive(!turningOn)
            setPhase("done")
            toast.success(turningOn ? `${s.name} is live` : `${s.name} rolled back`, {
              description: turningOn
                ? `${list.length} steps done in order.${s.replaces ? ` ${s.replaces.name} is off.` : ""}`
                : `${s.replaces ? `${s.replaces.name} is back on. ` : ""}Nothing was lost.`,
            })
            timers.current.push(setTimeout(() => setPhase("idle"), 1600))
          }
        }, 750 * (i + 1))
      )
    })
  }

  const agents = agentsIn(s)
  const roots = s.parts.filter((p) => p.start.kind !== "called")

  return (
    <>
      <PageHeader
        crumbs={[{ label: "Workflows", href: "/workflows" }, { label: "Solutions", href: "/workflows#solutions" }, { label: s.name }]}
        title={s.name}
        description={s.desc}
        actions={
          <>
            <span className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm">
              <i className={cn("size-2 rounded-full", live ? "bg-green-600" : "bg-zinc-400")} />
              {live ? "Live" : "Off"} · {s.parts.length} workflows
            </span>
            {live ? (
              <Button variant="outline" disabled={phase === "running"} onClick={() => run(backSteps, false)}>
                <RotateCcw /> Roll back
              </Button>
            ) : (
              <Button disabled={phase === "running"} onClick={() => run(onSteps, true)}>
                <Power /> Turn on {s.name}
              </Button>
            )}
          </>
        }
      />

      {s.replaces ? (
        <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-3 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-100">
          <span className="font-medium">Replaces {s.replaces.name}</span>
          <ToneBadge tone={oldLive ? "green" : "muted"}>{oldLive ? "Still live" : "Off"}</ToneBadge>
          <span className="text-[13px]">{oldLive ? s.replaces.note : "Turned off when this went live. Roll back turns it on again."}</span>
        </div>
      ) : null}

      {/* How it fits together */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-lg font-medium">How it fits together</h2>
            <span className="text-[13px] text-muted-foreground">Click a workflow to see what it does, its agents and its activity.</span>
          </div>
          <Legend />
        </div>
        <div className="overflow-x-auto rounded-xl border bg-zinc-50 bg-[radial-gradient(#e4e4e7_1px,transparent_1px)] bg-size-[16px_16px] p-6 [contain:inline-size] dark:bg-zinc-900 dark:bg-[radial-gradient(#3f3f46_1px,transparent_1px)]">
          <div className="flex w-max flex-col">
            {roots.map((root, ri) => {
              const callees = (root.calls ?? []).map((c) => ({ ...c, part: byId(c.id) }))
              // A dashed hand-off into the next row, from the root or from one of its callees.
              const nextRoot = roots[ri + 1]
              const feeder = [root, ...callees.map((c) => c.part)].find((p) => p.feeds?.id === nextRoot?.id)
              const fan = callees.length > 1
              return (
                <div key={root.id} className="flex flex-col">
                  <div className="flex items-center">
                    <Node p={root} live={live || s.status === "live"} onOpen={setOpen} active={open?.id === root.id} />
                    {callees.length ? (
                      fan ? (
                        <div className="flex items-stretch">
                          <span aria-hidden className="w-10 self-center border-t-2 border-zinc-400 dark:border-zinc-500" />
                          <div className="relative flex flex-col gap-2 border-l-2 border-zinc-400 py-2 pl-0 dark:border-zinc-500">
                            {callees.map((c) => (
                              <div key={c.id} className="flex items-center">
                                <span className="flex w-36 items-center">
                                  <span className="h-0.5 w-3 bg-zinc-400 dark:bg-zinc-500" />
                                  <span className="rounded-full border bg-background px-2 py-0.5 text-[11px] font-medium whitespace-nowrap">{c.how}</span>
                                  <span className="h-0.5 flex-1 bg-zinc-400 dark:bg-zinc-500" />
                                  <ArrowRight className="-ml-1 size-3.5 text-zinc-500" />
                                </span>
                                <Node p={c.part} compact live={live || s.status === "live"} onOpen={setOpen} active={open?.id === c.id} />
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        callees.map((c) => (
                          <div key={c.id} className="flex items-center">
                            <span className="flex w-40 flex-col items-center px-2">
                              <span className="text-[11px] font-medium whitespace-nowrap text-muted-foreground">starts it {c.how}</span>
                              <span className="flex w-full items-center">
                                <span className="h-0.5 flex-1 bg-zinc-400 dark:bg-zinc-500" />
                                <ArrowRight className="-ml-1 size-4 text-zinc-500" />
                              </span>
                            </span>
                            <Node p={c.part} live={live || s.status === "live"} onOpen={setOpen} active={open?.id === c.id} />
                          </div>
                        ))
                      )
                    ) : null}
                  </div>
                  {nextRoot ? (
                    <div className="flex items-center gap-2 py-2 pl-[110px] text-[12px] text-muted-foreground">
                      <span className="flex flex-col items-center">
                        <span className="h-4 border-l-2 border-dashed border-zinc-400 dark:border-zinc-500" />
                        <ArrowDown className="-mt-1 size-3.5 text-zinc-500" />
                      </span>
                      {feeder?.feeds ? (
                        <span>
                          <b className="font-medium text-foreground">{feeder.n}</b> hands {feeder.feeds.what} to <b className="font-medium text-foreground">{nextRoot.n}</b>, which picks them up on its next run
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Switch it on and off as one */}
      <Card className="gap-4 px-6 py-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="font-semibold">{live && phase === "idle" ? "Roll back in one click" : "Turn it on in one click"}</span>
            <span className="text-[13px] text-muted-foreground">
              {live && phase === "idle"
                ? s.replaces
                  ? "If something goes wrong, this turns the schedules off and puts the old workflow back."
                  : "If something goes wrong, this turns it off. Runs already started finish."
                : `Moneiva does these ${onSteps.length} steps for you, in this order. Workflows ${s.parts
                    .filter((p) => p.start.kind === "called")
                    .map((p) => p.n)
                    .join(" and ")} have no schedule; they run when they're called.`}
            </span>
          </div>
          {phase === "idle" ? (
            live ? (
              <Button variant="outline" onClick={() => run(backSteps, false)}>
                <RotateCcw /> Roll back
              </Button>
            ) : (
              <Button onClick={() => run(onSteps, true)}>
                <Power /> Turn on in this order
              </Button>
            )
          ) : null}
        </div>
        <ol className="grid gap-2 md:grid-flow-col md:auto-cols-fr">
          {shownSteps.map((st, i) => {
            const done = phase !== "idle" && i < doneSteps
            const doing = phase === "running" && i === doneSteps
            return (
              <li
                key={st.id + i}
                className={cn(
                  "flex items-start gap-2.5 rounded-lg border px-3 py-2.5 transition-colors duration-300",
                  done && "border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-950",
                  doing && "border-blue-300 bg-blue-50 dark:border-blue-800 dark:bg-blue-950"
                )}
              >
                <span
                  className={cn(
                    "grid size-6 flex-none place-items-center rounded-full bg-muted text-xs font-semibold transition-colors",
                    done && "bg-green-600 text-white",
                    doing && "bg-blue-600 text-white"
                  )}
                >
                  {done ? <Check className="size-3.5" /> : doing ? <Loader className="size-3.5 animate-spin" /> : i + 1}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="text-sm font-medium">{st.label}</span>
                  <span className="text-xs text-muted-foreground">{st.sub}</span>
                </span>
              </li>
            )
          })}
        </ol>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="gap-0 py-0">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b px-5 py-3.5">
            <span className="font-semibold">Recent runs, start to finish</span>
            <span className="text-[13px] text-muted-foreground">One row per run of the whole solution</span>
          </div>
          <ul className="divide-y">
            {s.runs.map((r) => (
              <li key={r.when} className="flex items-start gap-3 px-5 py-3">
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-[13px] text-muted-foreground">{r.when}</span>
                  <span className="text-sm">{r.story}</span>
                </span>
                <ToneBadge tone={r.result === "Done" ? "green" : r.result === "Waiting" ? "amber" : "red"}>{r.result}</ToneBadge>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="gap-3 px-5 py-4">
          <span className="font-semibold">Agents working together</span>
          <span className="-mt-2 text-[13px] text-muted-foreground">Each one does its part. Open its activity to follow it.</span>
          {agents.length ? (
            <ul className="flex flex-col gap-2">
              {agents.map((a) => (
                <li key={a} className="flex items-center gap-2.5 rounded-lg border px-3 py-2">
                  <Bot className="size-4 text-muted-foreground" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-sm font-medium">{a}</span>
                    <span className="text-xs text-muted-foreground">
                      In {s.parts.filter((p) => p.agents.includes(a)).map((p) => p.n).join(", ")}
                    </span>
                  </span>
                  <Link href={activityForAgent(a)} className="text-[13px] font-medium text-blue-600 hover:underline dark:text-blue-400">
                    Activity
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <span className="text-sm text-muted-foreground">No agents. These workflows run on their own.</span>
          )}
        </Card>
      </div>

      <Sheet open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <SheetContent className="w-full gap-0 sm:max-w-md">
          {open ? <PartSheet p={open} s={s} byId={byId} /> : null}
        </SheetContent>
      </Sheet>
    </>
  )
}

function startText(p: Part) {
  return p.start.kind === "called" ? p.start.text : p.start.text
}

function StartChip({ p }: { p: Part }) {
  const Icon = p.start.kind === "schedule" ? Clock : p.start.kind === "event" ? Zap : CornerDownRight
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-1 rounded-md px-1.5 text-[11px] font-medium",
        p.start.kind === "schedule"
          ? "bg-indigo-50 text-blue-800 dark:bg-indigo-950 dark:text-blue-200"
          : p.start.kind === "event"
            ? "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200"
            : "bg-muted text-muted-foreground"
      )}
    >
      <Icon className="size-3 flex-none" />
      <span className="max-w-[170px] truncate">{p.start.text}</span>
    </span>
  )
}

function Node({ p, live, compact, active, onOpen }: { p: Part; live: boolean; compact?: boolean; active?: boolean; onOpen: (p: Part) => void }) {
  const failed = p.last.startsWith("Couldn't")
  return (
    <button
      type="button"
      onClick={() => onOpen(p)}
      className={cn(
        "flex flex-col gap-1.5 rounded-xl border bg-card text-left shadow-xs transition hover:shadow-md",
        compact ? "w-[250px] px-3 py-2.5" : "w-[260px] px-3.5 py-3",
        active && "ring-2 ring-blue-600",
        failed && "border-red-300 dark:border-red-900"
      )}
    >
      <span className="flex items-center gap-2">
        <span className="grid size-[22px] flex-none place-items-center rounded-full bg-zinc-800 text-[11px] font-semibold text-white dark:bg-zinc-200 dark:text-zinc-900">
          {p.n}
        </span>
        <StartChip p={p} />
      </span>
      <span className="text-sm leading-snug font-medium">{p.name}</span>
      {!compact ? <span className="text-xs leading-snug text-muted-foreground">{p.does}</span> : null}
      <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <i className={cn("size-1.5 rounded-full", failed ? "bg-red-600" : live ? "bg-green-600" : "bg-zinc-400")} />
        {failed ? p.last : live ? p.last : p.start.kind === "called" ? "Runs when called" : "Off"}
        {p.agents.length ? <span className="ml-auto inline-flex items-center gap-1"><Bot className="size-3" />{p.agents.length}</span> : null}
      </span>
    </button>
  )
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-1.5">
        <span className="flex items-center">
          <span className="h-0.5 w-5 bg-zinc-500" />
          <ArrowRight className="-ml-1 size-3 text-zinc-500" />
        </span>
        Starts the next one
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-0 w-5 border-t-2 border-dashed border-zinc-500" />
        Hands its results on
      </span>
      <span className="inline-flex items-center gap-1">
        <Clock className="size-3" /> Runs on a schedule
      </span>
      <span className="inline-flex items-center gap-1">
        <CornerDownRight className="size-3" /> Only runs when called
      </span>
    </div>
  )
}

function PartSheet({ p, s, byId }: { p: Part; s: Solution; byId: (id: string) => Part }) {
  const caller = p.start.kind === "called" ? byId(p.start.by) : null
  return (
    <>
      <SheetHeader className="border-b p-5">
        <span className="text-xs font-medium text-muted-foreground">
          {s.name} · workflow {p.n} of {s.parts.length}
        </span>
        <SheetTitle className="text-lg">{p.name}</SheetTitle>
        <SheetDescription>{p.does}.</SheetDescription>
      </SheetHeader>
      <div className="flex flex-col gap-4 p-5 text-sm">
        <Row label="Starts">
          {caller ? (
            <>
              When <b className="font-medium">{caller.n}. {caller.name}</b> calls it
              {caller.calls?.find((c) => c.id === p.id)?.how ? `, ${caller.calls.find((c) => c.id === p.id)!.how.toLowerCase()}` : ""}. It has no schedule of its own.
            </>
          ) : (
            p.start.text
          )}
        </Row>
        {p.calls?.length ? (
          <Row label="Starts these">
            <ul className="flex flex-col gap-1">
              {p.calls.map((c) => (
                <li key={c.id}>
                  {byId(c.id).n}. {byId(c.id).name} <span className="text-muted-foreground">· {c.how}</span>
                </li>
              ))}
            </ul>
          </Row>
        ) : null}
        {p.feeds ? (
          <Row label="Hands on">
            {p.feeds.what} to {byId(p.feeds.id).n}. {byId(p.feeds.id).name}
          </Row>
        ) : null}
        <Row label="Agents">
          {p.agents.length ? (
            <ul className="flex flex-col gap-1">
              {p.agents.map((a) => (
                <li key={a} className="flex items-center justify-between gap-2">
                  {a}
                  <Link href={activityForAgent(a)} className="text-[13px] font-medium text-blue-600 hover:underline dark:text-blue-400">
                    See its activity
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <span className="text-muted-foreground">None. It runs on its own.</span>
          )}
        </Row>
        <Row label="Last run">{p.last}</Row>
        <div className="flex flex-wrap gap-2 pt-1">
          {p.href ? (
            <Button size="sm" asChild>
              <Link href={p.href}>Open its canvas</Link>
            </Button>
          ) : (
            <Button size="sm" onClick={() => toast("This workflow's canvas isn't part of the mockup yet.")}>
              Open its canvas
            </Button>
          )}
          <Button size="sm" variant="outline" asChild>
            <Link href="/activity">See its runs in Activity</Link>
          </Button>
        </div>
      </div>
    </>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div>{children}</div>
    </div>
  )
}
