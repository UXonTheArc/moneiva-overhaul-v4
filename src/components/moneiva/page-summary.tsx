"use client"

import { usePathname } from "next/navigation"
import { Layers, Sparkles } from "lucide-react"

import { cn } from "@/lib/utils"
import { setViewMode, useViewMode } from "@/components/moneiva/view-mode"
import { AUTOMATIONS, SIMPLE_FLOWS } from "@/lib/moneiva/automations-data"
import { summaryFor, type PageSummary as Summary } from "@/lib/moneiva/page-summaries"
import { solutionById } from "@/lib/moneiva/solutions-data"

const TONE = {
  blue: "text-blue-700 dark:text-blue-300",
  amber: "text-amber-700 dark:text-amber-300",
  red: "text-red-700 dark:text-red-300",
  green: "text-green-700 dark:text-green-300",
}

function fromSolution(path: string): Summary | null {
  if (!path.startsWith("/workflows/solutions/")) return null
  const sol = solutionById(path.split("/")[3])
  if (!sol) return null
  const roots = sol.parts.filter((p) => p.start.kind !== "called")
  return {
    purpose: sol.desc,
    stats: sol.today.map((t) => ({ n: t.n, label: t.label, tone: "blue" as const })),
    points: roots.map((r) => {
      const calls = (r.calls ?? []).map((c) => sol.parts.find((p) => p.id === c.id)!)
      const start = r.start.kind === "schedule" ? r.start.text.toLowerCase() : `when there's a ${r.start.text.toLowerCase()}`
      return calls.length > 2
        ? `${r.name}, ${start}, then hands each one to the right workflow (${calls.length} kinds).`
        : calls.length
          ? `${r.name} runs ${start}, then starts "${calls.map((c) => c.name).join(", ")}" ${r.calls![0].how}.`
          : `${r.name} runs ${start}.`
    }),
    deep: "Deep dive shows the map of how they connect and each workflow's details.",
  }
}

function fromFlow(path: string): Summary | null {
  const id = path.split("/")[2]
  const flow = SIMPLE_FLOWS[id]
  const row = AUTOMATIONS.find((a) => a.id === id)
  if (!flow || !row) return null
  const steps = [...flow.steps, ...(flow.branch ? [flow.branch.question] : []), ...(flow.tail ?? [])]
  return {
    purpose: row.desc + ".",
    points: steps.map((s, i) => `${i + 1}. ${s.title}.`),
    deep: "Deep dive shows the full canvas with every branch.",
  }
}

/** Simple view only: a plain-language summary at the top of the page. */
export function PageSummary() {
  const path = usePathname()
  const mode = useViewMode()
  if (mode !== "simple") return null
  const s = fromSolution(path) ?? fromFlow(path) ?? summaryFor(path)
  if (!s) return null
  return (
    <section
      aria-label="In short"
      className="relative overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 via-background to-background p-6 dark:border-blue-950 dark:from-blue-950/50"
    >
      <div className="flex items-center gap-2 text-[13px] font-semibold tracking-wide text-blue-700 uppercase dark:text-blue-300">
        <Sparkles className="size-4" /> In short
      </div>
      <p className="mt-2 max-w-3xl text-[20px] leading-snug font-semibold tracking-tight text-gray-900 dark:text-gray-50">{s.purpose}</p>

      {s.stats?.length ? (
        <div className="mt-5 flex flex-wrap gap-x-10 gap-y-4">
          {s.stats.map((x) => (
            <div key={x.label} className="flex flex-col">
              <span className={cn("text-[34px] leading-none font-bold tracking-tight tabular-nums", x.tone ? TONE[x.tone] : "")}>{x.n}</span>
              <span className="mt-1 text-[13px] text-muted-foreground">{x.label}</span>
            </div>
          ))}
        </div>
      ) : null}

      <ul className="mt-5 grid max-w-4xl gap-2 text-[15px] sm:grid-cols-2">
        {s.points.map((p) => (
          <li key={p} className="flex gap-2.5">
            <span aria-hidden className="mt-[9px] size-1.5 flex-none rounded-full bg-blue-600" />
            <span>{p}</span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => setViewMode("deep")}
        className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-blue-700 hover:underline dark:text-blue-300"
      >
        <Layers className="size-3.5" /> {s.deep} Switch to Deep dive
      </button>
    </section>
  )
}
