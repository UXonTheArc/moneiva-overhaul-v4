"use client"

import Link from "next/link"
import { useState } from "react"
import { ArrowRight, Check, Inbox, MessageSquare, Phone, Workflow } from "lucide-react"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

/**
 * Home answers the tester's questions, in order:
 * what needs me, are my goals being met, what's ready for Autopilot, and what got done.
 * Situations (the Operator) and workflows sit side by side as "jobs" on the same Learn → Autopilot ladder.
 */

const NEEDS = [
  { n: 4, label: "replies to approve" },
  { n: 1, label: "call to return" },
  { n: 3, label: "new situations to name" },
  { n: 1, label: "workflow that couldn't finish", href: "/workflows/damage-report" },
]

type Goal = { name: string; now: string; target: string; pct: number; on: boolean; trend: string; source: string; href: string }
const GOALS: Goal[] = [
  { name: "Replies sent as written", now: "86%", target: "Goal 90%", pct: 86 / 90, on: false, trend: "Up 4 points this week", source: "Email and texts", href: "/activity?agent=Email%20and%20texts" },
  { name: "Answered within 5 minutes", now: "97%", target: "Goal 95%", pct: 1, on: true, trend: "Steady", source: "Email and texts, Inbound phone line", href: "/activity" },
  { name: "Team hours saved", now: "41 h", target: "Goal 40 h a week", pct: 1, on: true, trend: "6 more than last week", source: "All agents", href: "/trends" },
  { name: "Loads waiting on a BOL over 2 days", now: "9", target: "Goal 0", pct: 0.35, on: false, trend: "Grouping BOLs is built for this", source: "Grouping BOLs", href: "/workflows/grouping-bols" },
]

type Job = {
  name: string
  kind: "situation" | "workflow"
  from: string
  to: string
  progress: number
  of: number
  measure: string
  ready: boolean
  href: string
  action: string
}
const JOBS: Job[] = [
  { name: "PRO tracking request", kind: "situation", from: "Shadow", to: "Review", progress: 6, of: 6, measure: "matched your team", ready: true, href: "/playbook?type=PRO%20tracking%20request", action: "Move to Review" },
  { name: "Grouping BOLs", kind: "workflow", from: "Test runs", to: "Live", progress: 14, of: 20, measure: "clean test runs", ready: false, href: "/workflows/grouping-bols", action: "Open" },
  { name: "Late load updates", kind: "workflow", from: "Review", to: "Autopilot", progress: 18, of: 20, measure: "runs approved as is", ready: false, href: "/workflows/late", action: "Open" },
  { name: "ETA or status request", kind: "situation", from: "Review", to: "Autopilot", progress: 16, of: 50, measure: "replies approved as written", ready: false, href: "/playbook?type=ETA%20or%20status%20request", action: "Open" },
]

type Done = { icon: "mail" | "phone" | "flow"; big: string; text: string; by: string; href: string }
const DONE: Done[] = [
  { icon: "mail", big: "41", text: "emails sorted and answered", by: "Email classification", href: "/workflows/email-classification" },
  { icon: "flow", big: "12", text: "customers got a new ETA before they asked", by: "Late load updates", href: "/workflows/late" },
  { icon: "phone", big: "9", text: "calls answered, 3 after hours", by: "Inbound phone line", href: "/activity?agent=Inbound%20phone%20line" },
  { icon: "flow", big: "7", text: "drivers reached about damage reports", by: "OS&D phone check", href: "/workflows/osd-phone-check" },
  { icon: "flow", big: "31", text: "BOLs collected in test runs", by: "Grouping BOLs", href: "/workflows/grouping-bols" },
]

const ICON = { mail: MessageSquare, phone: Phone, flow: Workflow }

export function NeedsYou() {
  const total = NEEDS.reduce((n, x) => n + x.n, 0)
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 dark:border-amber-900 dark:bg-amber-950">
      <span className="grid size-10 place-items-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200">
        <Inbox className="size-5" aria-hidden />
      </span>
      <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-0.5">
        <span className="text-[17px] font-semibold">{total} things need you</span>
        <span className="text-amber-900 dark:text-amber-200">
          {NEEDS.map((x, i) => (
            <span key={x.label}>
              {i ? " · " : ""}
              {x.n} {x.label}
            </span>
          ))}
        </span>
      </div>
      <Button asChild>
        <Link href="/inbox">
          Open Inbox
          <ArrowRight />
        </Link>
      </Button>
    </div>
  )
}

function Section({ title, sub, link, children }: { title: string; sub: string; link?: { label: string; href: string }; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
          <span className="text-muted-foreground">{sub}</span>
        </div>
        {link ? (
          <Link href={link.href} className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
            {link.label} <ArrowRight className="size-3.5" />
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  )
}

export function Goals() {
  return (
    <Section title="Your goals" sub="This week, against the targets your team set." link={{ label: "Edit goals", href: "/trends" }}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {GOALS.map((g) => (
          <Link key={g.name} href={g.href} className="group flex flex-col gap-2 rounded-2xl border bg-card px-5 py-4 shadow-xs transition hover:shadow-md">
            <span className="flex items-center justify-between gap-2 text-sm font-medium">
              {g.name}
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                  g.on ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" : "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200"
                )}
              >
                {g.on ? <Check className="size-3" /> : null}
                {g.on ? "On track" : "Behind"}
              </span>
            </span>
            <span className="flex items-baseline gap-2">
              <span className="text-[34px] leading-none font-bold tracking-tight">{g.now}</span>
              <span className="text-sm text-muted-foreground">{g.target}</span>
            </span>
            <span className="h-1.5 overflow-hidden rounded-full bg-muted">
              <span className={cn("block h-full rounded-full", g.on ? "bg-green-600" : "bg-amber-500")} style={{ width: `${Math.min(1, g.pct) * 100}%` }} />
            </span>
            <span className="text-xs text-muted-foreground">
              {g.trend} · {g.source}
            </span>
          </Link>
        ))}
      </div>
    </Section>
  )
}

export function ReadyForAutopilot() {
  const [moved, setMoved] = useState<string[]>([])
  return (
    <Section
      title="Ready for Autopilot"
      sub="Situations and workflows climb the same steps. Each one moves up when it reaches its goal and your team says so."
      link={{ label: "See all 23 jobs", href: "/operator" }}
    >
      <ul className="flex flex-col divide-y rounded-2xl border bg-card shadow-xs">
        {JOBS.map((j) => {
          const done = moved.includes(j.name)
          const pct = j.progress / j.of
          return (
            <li key={j.name} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-3.5">
              <span className="flex min-w-[220px] flex-[1_1_220px] flex-col gap-0.5">
                <Link href={j.href} className="font-medium hover:underline">
                  {j.name}
                </Link>
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  {j.kind === "workflow" ? <Workflow className="size-3.5" /> : <MessageSquare className="size-3.5" />}
                  {j.kind === "workflow" ? "Workflow" : "Situation"} · {done ? j.to : j.from} {done ? "" : `→ ${j.to}`}
                </span>
              </span>
              <span className="flex min-w-[220px] flex-[2_1_260px] flex-col gap-1">
                <span className="h-2 overflow-hidden rounded-full bg-muted">
                  <span className={cn("block h-full rounded-full", j.ready ? "bg-green-600" : "bg-[#2f5fa7]")} style={{ width: `${pct * 100}%` }} />
                </span>
                <span className="text-xs text-muted-foreground">
                  <b className="font-semibold text-foreground">
                    {j.progress} of {j.of}
                  </b>{" "}
                  {j.measure}
                  {j.ready ? " · goal reached" : ` · ${j.of - j.progress} to go`}
                </span>
              </span>
              <span className="flex w-[150px] justify-end">
                {done ? (
                  <span className="inline-flex items-center gap-1 text-sm font-medium text-green-700 dark:text-green-400">
                    <Check className="size-4" /> In {j.to}
                  </span>
                ) : j.ready ? (
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-green-300 text-green-800 hover:bg-green-50 dark:text-green-300"
                    onClick={() => {
                      setMoved((m) => [...m, j.name])
                      toast.success(`${j.name} moved to ${j.to}`, {
                        action: { label: "Undo", onClick: () => setMoved((m) => m.filter((x) => x !== j.name)) },
                      })
                    }}
                  >
                    {j.action}
                  </Button>
                ) : (
                  <Button size="sm" variant="ghost" asChild>
                    <Link href={j.href}>See why</Link>
                  </Button>
                )}
              </span>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}

export function WhatGotDone() {
  return (
    <Section title="What got done" sub="This week. Up 18% from the week before." link={{ label: "See all activity", href: "/activity" }}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {DONE.map((d) => {
          const Icon = ICON[d.icon]
          return (
            <Link key={d.text} href={d.href} className="flex flex-col gap-1 rounded-2xl border bg-card px-5 py-4 shadow-xs transition hover:shadow-md">
              <span className="text-[30px] leading-none font-bold tracking-tight">{d.big}</span>
              <span className="text-sm font-medium">{d.text}</span>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-1 text-xs text-muted-foreground">
                <Icon className="size-3.5" /> {d.by}
              </span>
            </Link>
          )
        })}
      </div>
    </Section>
  )
}
