"use client"

import Link from "next/link"
import { ArrowRight, Bot, Database, MessageCircleQuestion, User } from "lucide-react"

import { cn } from "@/lib/utils"
import { Card } from "@/components/ui/card"
import { StageBadge, ToneBadge, type Tone } from "@/components/moneiva/status"
import type { RequestType } from "@/lib/moneiva/data"
import { STORIES, type SituationStory, type StepBy } from "@/lib/moneiva/playbook-data"

const OUTCOME: Record<SituationStory["outcome"], { tone: Tone; label: string }> = {
  sent: { tone: "green", label: "Reply sent" },
  team: { tone: "blue", label: "Your team handled it" },
  waiting: { tone: "amber", label: "Waiting for approval" },
  escalated: { tone: "red", label: "Sent to a person" },
  none: { tone: "muted", label: "Nothing sent" },
}

const WHO: Record<StepBy, { label: string; icon: typeof Bot; cls: string }> = {
  Operator: { label: "Operator", icon: Bot, cls: "bg-indigo-50 text-blue-800 dark:bg-indigo-950 dark:text-blue-200" },
  Team: { label: "Your team", icon: User, cls: "bg-muted text-foreground/80" },
  System: { label: "Acme", icon: Database, cls: "bg-muted text-foreground/80" },
}

/** Activity, filtered to one situation. */
export const activityFor = (name: string) => `/activity?type=${encodeURIComponent(name)}`

/** Who does the work at each stage, in one line, so the steps read in context. */
const STAGE_LINE: Record<RequestType["stage"], string> = {
  Learn: "In Learn, your team does the work and the Operator watches.",
  Shadow: "In Shadow, your team does the work and the Operator predicts it.",
  Review: "In Review, the Operator does the work and a person approves it.",
  Autopilot: "On Autopilot, the Operator does the work on its own.",
}

/**
 * The Playbook summary for one situation: the latest real example as a short story.
 * The question, the steps taken (and who took them), and the result.
 */
export function SituationSummary({ t, compact = false, embedded = false, onOpen }: { t: RequestType; compact?: boolean; embedded?: boolean; onOpen?: () => void }) {
  const s = STORIES[t.name]
  if (!s) return null
  const out = OUTCOME[s.outcome]

  if (compact) {
    return (
      <Card className="gap-0 py-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-5 py-3.5">
          <span className="font-medium">{t.name}</span>
          <StageBadge stage={t.stage} />
          <span className="flex-1" />
          <span className="text-xs text-muted-foreground">Latest: {s.when}</span>
          {onOpen ? (
            <button type="button" onClick={onOpen} className="inline-flex items-center gap-1 text-[13px] font-medium text-blue-600 hover:underline dark:text-blue-400">
              Open <ArrowRight className="size-3.5" />
            </button>
          ) : null}
        </div>
        <div className="grid grid-cols-1 gap-4 px-5 py-4 text-sm md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)]">
          <Part label="Question">
            <span className="line-clamp-3">&ldquo;{s.asked}&rdquo;</span>
          </Part>
          <Part label="Steps">
            <ol className="flex flex-col gap-1">
              {s.steps.map((st, i) => (
                <li key={i} className="flex gap-2">
                  <span className="w-4 flex-none text-right text-muted-foreground tabular-nums">{i + 1}.</span>
                  <span>
                    <span className="font-medium">{WHO[st.by].label}:</span> {st.text}
                  </span>
                </li>
              ))}
            </ol>
          </Part>
          <Part label="Result">
            <ToneBadge tone={out.tone} className="self-start">
              {out.label}
            </ToneBadge>
            <span>{s.result}</span>
          </Part>
        </div>
      </Card>
    )
  }

  // Embedded: the bottom section of the situation's top card, under its stage status.
  const inner = (
    <>
      <div className={cn("flex flex-wrap items-baseline justify-between gap-2 px-6", embedded ? "pt-4 pb-1" : "border-b py-4")}>
        <div className="flex flex-col gap-0.5">
          <span className="font-semibold">Situation recap</span>
          <span className="text-[13px] text-muted-foreground">{STAGE_LINE[t.stage]}</span>
        </div>
        <Link href={activityFor(t.name)} className="inline-flex items-center gap-1 text-[13px] font-medium text-blue-600 hover:underline dark:text-blue-400">
          See every instance in Activity <ArrowRight className="size-3.5" />
        </Link>
      </div>

      <ol className="flex flex-col">
        {/* 1. The question */}
        <Beat n={1} title="The question" sub={`${s.from} · ${s.when}`}>
          <div className="flex gap-2.5 rounded-lg border bg-muted/40 px-3.5 py-3">
            <MessageCircleQuestion className="mt-0.5 size-4 flex-none text-muted-foreground" />
            <span>&ldquo;{s.asked}&rdquo;</span>
          </div>
        </Beat>

        {/* 2. The steps */}
        <Beat n={2} title="The steps taken" sub={`${s.steps.length} steps`}>
          <ul className="flex flex-col gap-2">
            {s.steps.map((st, i) => {
              const w = WHO[st.by]
              return (
                <li key={i} className="flex items-start gap-2.5">
                  <span className={cn("inline-flex h-6 flex-none items-center gap-1 rounded-md px-2 text-xs font-medium", w.cls)}>
                    <w.icon className="size-3.5" />
                    {w.label}
                  </span>
                  <span className="pt-0.5">{st.text}</span>
                </li>
              )
            })}
          </ul>
        </Beat>

        {/* 3. The result */}
        <Beat n={3} title="The result" last>
          <div className="flex flex-wrap items-center gap-2.5">
            <ToneBadge tone={out.tone}>{out.label}</ToneBadge>
            <span>{s.result}</span>
          </div>
        </Beat>
      </ol>
    </>
  )
  return embedded ? <div className="-mx-6 -mb-[22px] flex flex-col border-t">{inner}</div> : <Card className="gap-0 py-0">{inner}</Card>
}

function Part({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</span>
      {children}
    </div>
  )
}

function Beat({ n, title, sub, last, children }: { n: number; title: string; sub?: string; last?: boolean; children: React.ReactNode }) {
  return (
    <li className="relative flex gap-4 px-6 py-4">
      {/* The line that joins question, steps and result. */}
      {!last ? <span aria-hidden className="absolute top-11 bottom-0 left-[35px] w-px bg-border" /> : null}
      <span className="relative grid size-6 flex-none place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{n}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-medium">{title}</span>
          {sub ? <span className="text-[13px] text-muted-foreground">{sub}</span> : null}
        </div>
        {children}
      </div>
    </li>
  )
}
