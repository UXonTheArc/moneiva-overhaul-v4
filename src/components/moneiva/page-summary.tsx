"use client"

import { usePathname } from "next/navigation"
import { ArrowDown, Sparkles } from "lucide-react"

import { cn } from "@/lib/utils"
import { setViewMode, useViewMode } from "@/components/moneiva/view-mode"
import { AUTOMATIONS, SIMPLE_FLOWS } from "@/lib/moneiva/automations-data"
import { summaryFor, type PageSummary as Summary } from "@/lib/moneiva/page-summaries"
import { multiFlowById } from "@/lib/moneiva/workflow-parts-data"

const TONE = {
  blue: "text-blue-700 dark:text-blue-300",
  amber: "text-amber-700 dark:text-amber-300",
  red: "text-red-700 dark:text-red-300",
  green: "text-green-700 dark:text-green-300",
}

function fromParts(path: string): Summary | null {
  if (!path.startsWith("/workflows/")) return null
  const sol = multiFlowById(path.split("/")[2])
  if (!sol) return null
  const roots = sol.parts.filter((p) => p.start.kind !== "called")
  return {
    purpose: sol.desc,
    stats: sol.today.map((t) => ({ n: t.n, label: t.label, tone: "blue" as const })),
    points: roots.map((r) => {
      const calls = (r.calls ?? []).map((c) => sol.parts.find((p) => p.id === c.id)!)
      const start = r.start.kind === "schedule" ? r.start.text.toLowerCase() : `when there's a ${r.start.text.toLowerCase()}`
      return calls.length > 2
        ? `Part ${r.n}, ${r.name}, runs ${start}, then hands each one to the right part (${calls.length} kinds).`
        : calls.length
          ? `Part ${r.n}, ${r.name}, runs ${start}, then starts part ${calls.map((c) => c.n).join(", ")} ${r.calls![0].how}.`
          : `Part ${r.n}, ${r.name}, runs ${start}.`
    }),
    deep: "The full page shows the canvas of every part, where you can edit them, turn it on in order or roll it back.",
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
    deep: "The full page shows the canvas with every branch.",
  }
}

/** Simple view only: a plain-language summary at the top of the page. */
export function PageSummary() {
  const path = usePathname()
  const mode = useViewMode()
  if (mode !== "simple") return null
  const s = fromParts(path) ?? fromFlow(path) ?? summaryFor(path)
  if (!s) return null
  // Styled like the Minimal version: no frame, big bold type, white rounded cards on the gray page, one blue.
  return (
    <section aria-label="Explained" className="mv-explain flex flex-col gap-5 py-2">
      <div>
        <p className="mb-1 inline-flex items-center gap-1.5 text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">
          <Sparkles className="size-3.5 text-[#2f6fd0]" /> Explained
        </p>
        <p className="max-w-3xl text-[28px] leading-tight font-bold tracking-tight text-[#1d1d1f] sm:text-[32px] dark:text-gray-50">{s.purpose}</p>
      </div>

      {s.stats?.length ? (
        <div className={cn("grid gap-3", s.stats.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3")}>
          {s.stats.map((x) => (
            <div key={x.label} className="rounded-2xl bg-white p-6 shadow-[0_1px_2px_rgb(0_0_0/0.04)] dark:bg-zinc-900">
              <div className={cn("text-[48px] leading-none font-bold tracking-tight tabular-nums", x.tone === "red" ? "text-[#d93025]" : x.tone === "amber" ? "text-[#b25e09]" : x.tone === "green" ? "text-[#1e8e3e]" : "text-[#1d1d1f] dark:text-gray-50")}>
                {x.n}
              </div>
              <p className="mt-2 text-[15px] text-muted-foreground">{x.label}</p>
            </div>
          ))}
        </div>
      ) : null}

      <ol className="divide-y divide-black/5 overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04)] dark:divide-white/10 dark:bg-zinc-900">
        {s.points.map((p, i) => (
          <li key={p} className="flex min-h-14 items-center gap-3.5 px-5 py-3 text-[15px]">
            <span className="grid size-7 flex-none place-items-center rounded-full bg-[#2f6fd0]/10 text-[13px] font-semibold text-[#2f6fd0]">{i + 1}</span>
            <span>{p.replace(/^\d+\.\s*/, "")}</span>
          </li>
        ))}
      </ol>

      {/* The real page follows, so the explanation always sits on top of what it explains. */}
      <div className="flex items-center gap-3 pt-2 text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">
        <ArrowDown className="size-4 text-[#2f6fd0]" />
        The page itself
        <span className="h-px flex-1 bg-black/10 dark:bg-white/15" />
        <button type="button" onClick={() => setViewMode("deep")} className="font-medium tracking-normal normal-case text-[#2f6fd0] hover:underline">
          Hide explanation
        </button>
      </div>
    </section>
  )
}
