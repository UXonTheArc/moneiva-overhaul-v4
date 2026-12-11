import { Suspense } from "react"
import Link from "next/link"
import { ArrowRight, Inbox } from "lucide-react"

import { Page } from "@/components/moneiva/page-header"
import { PageSummary } from "@/components/moneiva/page-summary"
import { Deep } from "@/components/moneiva/view-mode"
import { LEARNING_AGENTS, TASK_AGENTS } from "@/lib/moneiva/agents-data"
import { AgentStrip } from "@/components/moneiva/home/agent-strip"
import { PeriodMenu } from "@/components/moneiva/home/period-menu"
import { HomeKpis } from "@/components/moneiva/kpi/home-kpis"
import { Wins } from "@/components/moneiva/home/wins"
import { StageBoard, StageBoardFromParams } from "@/components/moneiva/home/stage-board"
import { Button } from "@/components/ui/button"

export default function HomePage() {
  const op = LEARNING_AGENTS.find((a) => a.id === "op")!
  const phone = LEARNING_AGENTS.find((a) => a.id === "phone")!
  const taskCalls = TASK_AGENTS.filter((a) => a.kind === "outbound" || a.kind === "inbound").reduce((n, a) => n + Number(a.today), 0)
  return (
    <Page title="Home">
      {/* Welcome, styled like Minimal's Today: date, greeting, then one line with the day's numbers. */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="mb-1 text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">Friday, October 16</p>
          <h1 className="text-[34px] leading-tight font-bold tracking-tight text-gray-900 sm:text-[40px] dark:text-gray-50">Good morning, Taylor.</h1>
          <p className="mt-2 max-w-2xl text-[17px] leading-relaxed text-muted-foreground">
            The Operator handled <b className="font-semibold text-foreground">{op.today} emails and texts</b> and{" "}
            <b className="font-semibold text-foreground">{phone.today} calls</b> today, and task agents made{" "}
            <b className="font-semibold text-foreground">{taskCalls} calls</b>. <b className="font-semibold text-foreground">86%</b> needed no one.
          </p>
        </div>
        <PeriodMenu />
      </div>

      <PageSummary />

      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 dark:border-amber-900 dark:bg-amber-950">
        <span className="grid size-9 place-items-center rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200">
          <Inbox className="size-[18px]" aria-hidden />
        </span>
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-0.5">
          <span className="font-semibold">8 things need you</span>
          <span className="text-amber-900 dark:text-amber-200">
            4 replies to approve · 1 call to return · 3 new situations to name · oldest waiting 5 days
          </span>
        </div>
        <Button asChild>
          <Link href="/inbox">
            Open Inbox
            <ArrowRight />
          </Link>
        </Button>
      </div>

      <AgentStrip />

      <Deep>
        <HomeKpis />
      </Deep>

      <Wins />

      <section className="flex flex-col gap-3.5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-lg font-medium">Where the Operator is with each situation</h2>
            <span className="text-muted-foreground">
              Each card is one situation. It earns its way from Learn to Autopilot, and your team decides when it moves.
            </span>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/playbook">Open Playbook</Link>
          </Button>
        </div>
        <Suspense fallback={<StageBoard />}>
          <StageBoardFromParams />
        </Suspense>
        <span className="text-xs text-muted-foreground">
          Last 30 days: 159 emails read, 82 in Learn, 40 in Shadow and 37 in Review. Counting since Sep 16, 2026.
        </span>
      </section>
    </Page>
  )
}
