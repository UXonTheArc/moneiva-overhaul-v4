"use client"

import Link from "next/link"
import { useState } from "react"
import { ArrowRight, Bot, Clock, CornerDownRight, Layers3, Plus, Sparkles, Zap } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { AUTOMATIONS } from "@/lib/moneiva/automations-data"
import { NewSolutionDialog, type Made } from "./new-solution"
import { agentsIn, SOLUTIONS, SUGGESTION, type Part } from "@/lib/moneiva/solutions-data"

/** Workflows page: solutions first, so a job made of several workflows reads as one thing. */
export function SolutionsStrip() {
  const [dialog, setDialog] = useState<null | "new" | "group">(null)
  const [made, setMade] = useState<Made[]>([])
  const [hideTip, setHideTip] = useState(false)
  const grouped = made.some((m) => SUGGESTION.ids.every((id) => m.ids.includes(id)))
  return (
    <section id="solutions" className="flex scroll-mt-20 flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="flex items-center gap-2 text-lg font-medium">
            <Layers3 className="size-[18px] text-muted-foreground" /> Solutions
          </h2>
          <span className="text-[13px] text-muted-foreground">
            Workflows that do one job together. See how they connect, and turn them on or roll them back as one.
          </span>
        </div>
        <Button variant="outline" onClick={() => setDialog("new")}>
          <Plus /> New solution
        </Button>
      </div>

      {!hideTip && !grouped ? (
        // Moneiva noticed workflows that already hand work to each other.
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-100">
          <Sparkles className="size-4 flex-none" />
          <span className="min-w-0 flex-1">
            <b className="font-medium">2 workflows work together.</b> {SUGGESTION.why} Group them as a solution?
          </span>
          <Button size="sm" onClick={() => setDialog("group")}>
            Group them
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setHideTip(true)}>
            Not now
          </Button>
        </div>
      ) : null}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {SOLUTIONS.map((s) => {
          const roots = s.parts.filter((p) => p.start.kind !== "called")
          const agents = agentsIn(s)
          return (
            <Card key={s.id} className="gap-3 px-5 py-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <Link href={`/workflows/solutions/${s.id}`} className="font-semibold hover:underline">
                    {s.name}
                  </Link>
                  <span className="text-[13px] text-muted-foreground">{s.desc}</span>
                </div>
                <span className="inline-flex flex-none items-center gap-1.5 text-[13px]">
                  <i className={cn("size-2 rounded-full", s.status === "live" ? "bg-green-600" : "bg-zinc-400")} />
                  {s.status === "live" ? "Live" : "Off"}
                </span>
              </div>

              {/* The chain in one glance: each line starts with a scheduled or triggered workflow, then what it starts. */}
              <ol className="flex flex-col gap-1.5 rounded-lg bg-muted/50 px-3 py-2.5 text-[13px]">
                {roots.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center gap-1.5">
                    <Chip p={r} />
                    {r.calls?.length ? (
                      <>
                        <ArrowRight className="size-3.5 text-muted-foreground" />
                        {r.calls.length > 2 ? (
                          <span className="text-muted-foreground">{r.calls.length} workflows, one per kind of email</span>
                        ) : (
                          r.calls.map((c) => <Chip key={c.id} p={s.parts.find((p) => p.id === c.id)!} />)
                        )}
                      </>
                    ) : null}
                  </li>
                ))}
              </ol>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
                <span>{s.parts.length} workflows</span>
                <span className="inline-flex items-center gap-1">
                  <Bot className="size-3.5" /> {agents.length ? agents.join(", ") : "No agents"}
                </span>
                <Link href={`/workflows/solutions/${s.id}`} className="ml-auto inline-flex items-center gap-1 font-medium text-blue-600 hover:underline dark:text-blue-400">
                  Open solution <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </Card>
          )
        })}
        {made.map((m) => (
          <Card key={m.name} className="gap-3 px-5 py-4">
            <div className="flex items-start justify-between gap-3">
              <span className="font-semibold">{m.name}</span>
              <span className="rounded-md bg-indigo-50 px-1.5 text-[11px] font-medium text-blue-800 dark:bg-indigo-950 dark:text-blue-200">Just created</span>
            </div>
            <ol className="flex flex-wrap items-center gap-1.5 rounded-lg bg-muted/50 px-3 py-2.5 text-[13px]">
              {m.ids.map((id, i) => (
                <li key={id} className="inline-flex items-center gap-1.5">
                  {i ? <span className="h-0 w-4 border-t-2 border-dashed border-zinc-400" /> : null}
                  <span className="inline-flex h-6 items-center rounded-md border bg-background px-1.5">{AUTOMATIONS.find((a) => a.id === id)?.name}</span>
                </li>
              ))}
            </ol>
            <span className="text-[13px] text-muted-foreground">{m.ids.length} workflows · they keep running as before</span>
          </Card>
        ))}
      </div>

      <NewSolutionDialog
        open={dialog !== null}
        onOpenChange={(o) => !o && setDialog(null)}
        startWith={dialog === "group" ? "group" : undefined}
        onMade={(m) => setMade((all) => [...all, m])}
      />
    </section>
  )
}

function Chip({ p }: { p: Part }) {
  const Icon = p.start.kind === "schedule" ? Clock : p.start.kind === "event" ? Zap : CornerDownRight
  return (
    <span className="inline-flex h-6 items-center gap-1 rounded-md border bg-background px-1.5">
      <span className="font-semibold tabular-nums">{p.n}</span>
      <Icon className="size-3 text-muted-foreground" />
      <span className="max-w-[200px] truncate">{p.name}</span>
    </span>
  )
}
