"use client"

import Link from "next/link"
import { AlertTriangle, ArrowRight, Check, ChevronRight, Clock, Minus, X } from "lucide-react"
import { toast } from "sonner"

import { ToneBadge } from "@/components/moneiva/status"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import type { FlowRun, RunTrail } from "@/lib/moneiva/workflow-parts-data"
import { cn } from "@/lib/utils"

const toneOf = (r: FlowRun) => (r.result === "Done" ? "green" : r.result === "Waiting" ? "amber" : "red") as "green" | "amber" | "red"

/**
 * Runs of a multi-part workflow. Every run opens its details.
 * Runs that couldn't finish or are waiting get a banner on top and a "See why" right next to their badge,
 * so nobody has to look elsewhere on the page to find out what happened.
 */
export function RunsList({ runs, onOpen }: { runs: FlowRun[]; onOpen: (id: string) => void }) {
  const problems = runs.filter((r) => r.result !== "Done")
  const worst = problems.find((r) => r.result === "Couldn't finish") ?? problems[0]
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b px-5 py-3.5">
        <span className="font-semibold">Recent runs, start to finish</span>
        <span className="text-[13px] text-muted-foreground">Open a run to see what each part did</span>
      </div>
      {worst ? (
        <button
          type="button"
          onClick={() => onOpen(worst.id)}
          className={cn(
            "flex w-full items-center gap-3 border-b px-5 py-3 text-left transition-colors",
            worst.result === "Couldn't finish"
              ? "bg-red-50 hover:bg-red-100 dark:bg-red-950 dark:hover:bg-red-900"
              : "bg-amber-50 hover:bg-amber-100 dark:bg-amber-950 dark:hover:bg-amber-900"
          )}
        >
          <AlertTriangle className={cn("size-4 shrink-0", worst.result === "Couldn't finish" ? "text-red-700" : "text-amber-700")} aria-hidden />
          <span className="min-w-0 flex-1 text-sm">
            <b className="font-semibold">
              {problems.length === 1 ? "1 run" : `${problems.length} runs`} {worst.result === "Couldn't finish" ? "couldn't finish" : "waiting for a person"}.
            </b>{" "}
            {worst.why?.text.split(". ")[0]}.
          </span>
          <span className={cn("inline-flex shrink-0 items-center gap-1 text-sm font-medium", worst.result === "Couldn't finish" ? "text-red-800 dark:text-red-300" : "text-amber-800 dark:text-amber-300")}>
            See what happened <ArrowRight className="size-3.5" />
          </span>
        </button>
      ) : null}
      {runs.length === 0 ? <p className="px-5 py-8 text-center text-sm text-muted-foreground">No runs yet. Runs show here once you turn it on.</p> : null}
      <ul className="divide-y">
        {runs.map((r) => {
          const tone = toneOf(r)
          return (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => onOpen(r.id)}
                className={cn(
                  "flex w-full items-start gap-3 px-5 py-3 text-left transition-colors hover:bg-muted/60",
                  tone === "red" && "border-l-4 border-l-red-500 pl-4",
                  tone === "amber" && "border-l-4 border-l-amber-400 pl-4"
                )}
              >
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-[13px] text-muted-foreground">{r.when}</span>
                  <span className="text-sm">{r.story}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <ToneBadge tone={tone}>{r.result}</ToneBadge>
                  {tone === "green" ? (
                    <span className="inline-flex items-center gap-0.5 text-[13px] text-muted-foreground">
                      Details <ChevronRight className="size-3.5" />
                    </span>
                  ) : (
                    <span className={cn("inline-flex items-center gap-0.5 text-[13px] font-medium", tone === "red" ? "text-red-700 dark:text-red-400" : "text-amber-700 dark:text-amber-400")}>
                      See why <ChevronRight className="size-3.5" />
                    </span>
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

const MARK: Record<RunTrail["state"], { icon: typeof Check; cls: string }> = {
  done: { icon: Check, cls: "border-green-200 bg-green-50 text-green-700 dark:border-green-900 dark:bg-green-950 dark:text-green-300" },
  fail: { icon: X, cls: "border-red-200 bg-red-100 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300" },
  wait: { icon: Clock, cls: "border-amber-200 bg-amber-100 text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300" },
  skip: { icon: Minus, cls: "border-border bg-card text-zinc-400" },
}

/** The run's details: why it stopped (with the fix right there), then what each part did. */
export function RunSheet({ run, flowName, onClose }: { run: FlowRun | null; flowName: string; onClose: () => void }) {
  const tone = run ? toneOf(run) : "green"
  return (
    <Sheet open={!!run} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 sm:max-w-md">
        {run ? (
          <>
            <SheetHeader className="border-b">
              <span className="text-[13px] text-muted-foreground">{flowName} · run</span>
              <SheetTitle className="flex flex-wrap items-center gap-2 text-xl">
                {run.when}
                <ToneBadge tone={tone}>{run.result}</ToneBadge>
              </SheetTitle>
              <SheetDescription>{run.story}</SheetDescription>
            </SheetHeader>
            <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-4">
              {run.why ? (
                <section
                  data-tour-panel
                  className={cn(
                    "flex flex-col gap-1 rounded-xl border px-4 py-3",
                    tone === "red" ? "border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950" : "border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950"
                  )}
                >
                  <strong className={cn("font-semibold", tone === "red" ? "text-red-800 dark:text-red-200" : "text-amber-800 dark:text-amber-200")}>{run.why.title}</strong>
                  <span className="text-sm">{run.why.text}</span>
                </section>
              ) : null}
              <section className="flex flex-col gap-2">
                <h3 className="font-semibold">What happened, part by part</h3>
                <ol className="flex flex-col">
                  {run.trail.map((t, i) => {
                    const M = MARK[t.state]
                    return (
                      <li key={i} className="grid grid-cols-[28px_minmax(0,1fr)_auto] items-start gap-3 border-b py-2.5 last:border-b-0">
                        <span className={cn("grid size-6 place-items-center rounded-full border", M.cls)}>
                          <M.icon className="size-3.5" aria-hidden />
                        </span>
                        <span className="flex min-w-0 flex-col">
                          <span className="text-[12px] text-muted-foreground">Part {t.part}</span>
                          <span className={cn("font-medium", t.state === "fail" && "text-red-800 dark:text-red-300", t.state === "skip" && "text-zinc-400")}>{t.title}</span>
                          <span className={cn("text-[13px] text-muted-foreground", t.state === "skip" && "text-zinc-400")}>{t.detail}</span>
                        </span>
                        <span className={cn("text-[13px] text-muted-foreground", t.state === "fail" && "text-red-700", t.state === "wait" && "text-amber-700")}>{t.time}</span>
                      </li>
                    )
                  })}
                </ol>
              </section>
            </div>
            <div className="flex flex-wrap gap-2 border-t p-4">
              {run.actions.map((a, i) =>
                a.href === "#rerun" ? (
                  <Button key={a.label} variant="outline" onClick={() => toast("Fix the agent first. Its number still can't place calls.")}>
                    {a.label}
                  </Button>
                ) : (
                  <Button key={a.label} variant={i === 0 && run.result !== "Done" ? "default" : "outline"} asChild>
                    <Link href={a.href}>
                      {a.label}
                      {i === 0 && run.result !== "Done" ? <ArrowRight /> : null}
                    </Link>
                  </Button>
                )
              )}
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}
