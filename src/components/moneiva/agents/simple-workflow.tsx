"use client"

import { Pencil } from "lucide-react"
import { toast } from "sonner"

import { PageHeader } from "@/components/moneiva/page-header"
import { StatusDot, ToneBadge } from "@/components/moneiva/status"
import { Button } from "@/components/ui/button"
import type { AutomationRow, SimpleFlow, SimpleStep } from "@/lib/moneiva/automations-data"

import { CanvasSurface, StepCard } from "./canvas"

/** A smaller workflow: its canvas opens read-only, so anyone can see how it runs without starting an edit. */
export function SimpleWorkflow({ row, flow }: { row: AutomationRow; flow: SimpleFlow }) {
  // Number the steps in reading order: main line, the question, each branch, then the tail.
  const order = [...flow.steps, ...(flow.branch ? [flow.branch.question, ...flow.branch.yes, ...flow.branch.no] : []), ...(flow.tail ?? [])]
  const card = (s: SimpleStep) => <StepCard n={String(order.indexOf(s) + 1)} kind={s.kind} title={s.title} sub={s.sub} className="w-[260px]" />
  const line = <span aria-hidden className="h-6 w-0.5 bg-zinc-300 dark:bg-zinc-700" />
  const column = (steps: SimpleStep[]) =>
    steps.map((s, i) => (
      <div key={s.title} className="flex flex-col items-center">
        {i > 0 ? line : null}
        {card(s)}
      </div>
    ))

  return (
    <>
      <PageHeader
        crumbs={[{ label: "Workflows", href: "/workflows" }, { label: row.name }]}
        title={row.name}
        description={row.desc}
        actions={
          <>
            <span className="inline-flex h-9 items-center rounded-md border px-3">
              <StatusDot status={row.status} />
            </span>
            <Button
              onClick={() => toast("Editing this canvas isn't part of the mockup. Damage report follow-up and OS&D phone check can be edited.")}
            >
              <Pencil /> Edit canvas
            </Button>
          </>
        }
      />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[13px] text-muted-foreground">
        <span>
          <b className="font-medium text-foreground">Starts:</b> {row.trigger}
        </span>
        <span>
          <b className="font-medium text-foreground">Uses:</b> {row.agents}
        </span>
        <span>
          <b className="font-medium text-foreground">Last run:</b> {row.last}
        </span>
        <span>{flow.published}</span>
      </div>

      <CanvasSurface>
        {column(flow.steps)}
        {flow.branch ? (
          <>
            {line}
            {card(flow.branch.question)}
            <div className="relative flex items-start gap-10 pt-[18px]">
              <div className="absolute top-0 right-1/4 left-1/4 h-[18px] rounded-t-lg border-2 border-b-0 border-zinc-300 dark:border-zinc-700" />
              <div className="flex flex-col items-center">
                <ToneBadge tone="green" className="mb-2">
                  {flow.branch.yesLabel}
                </ToneBadge>
                {column(flow.branch.yes)}
              </div>
              <div className="flex flex-col items-center">
                <ToneBadge tone="amber" className="mb-2">
                  {flow.branch.noLabel}
                </ToneBadge>
                {column(flow.branch.no)}
              </div>
            </div>
          </>
        ) : null}
        {flow.tail?.length ? (
          <>
            {line}
            {column(flow.tail)}
          </>
        ) : null}
      </CanvasSurface>
      <span className="text-[13px] text-muted-foreground">You&apos;re viewing the live canvas. Nothing changes until someone clicks Edit canvas.</span>
    </>
  )
}
