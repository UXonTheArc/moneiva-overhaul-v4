import { Page } from "@/components/moneiva/page-header"
import { PageSummary } from "@/components/moneiva/page-summary"
import { LEARNING_AGENTS, TASK_AGENTS } from "@/lib/moneiva/agents-data"
import { AgentStrip } from "@/components/moneiva/home/agent-strip"
import { PeriodMenu } from "@/components/moneiva/home/period-menu"
import { Goals, NeedsYou, ReadyForAutopilot, WhatGotDone } from "@/components/moneiva/home/today"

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
            <b className="font-semibold text-foreground">{taskCalls} calls</b>. <b className="font-semibold text-foreground">86%</b> needed no one, and <b className="font-semibold text-foreground">2 of your 4 goals</b> are on track.
          </p>
        </div>
        <PeriodMenu />
      </div>

      <PageSummary />

      <NeedsYou />
      <Goals />
      <ReadyForAutopilot />
      <WhatGotDone />

      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-xl font-semibold tracking-tight">Your agents</h2>
          <span className="text-muted-foreground">Who did the work. Open one to see how it runs.</span>
        </div>
        <AgentStrip />
      </section>
    </Page>
  )
}
