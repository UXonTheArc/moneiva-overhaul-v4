"use client"

import Link from "next/link"
import { ArrowRight, Bot, Layers3, Workflow } from "lucide-react"

import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { StageBadge } from "@/components/moneiva/status"
import type { Agent } from "@/lib/moneiva/agents-data"
import { requestTypesFor } from "@/lib/moneiva/agents-extra-data"
import { AUTOMATIONS } from "@/lib/moneiva/automations-data"
import { activityForAgent, agentsIn, whereAgentWorks } from "@/lib/moneiva/solutions-data"

/**
 * Where an agent works: the solutions and workflows it's part of, the other agents it works with there,
 * and the situations it handles. Every line links to Activity filtered to this agent, so its work can be followed.
 */
export function WhereItWorks({ agent }: { agent: Agent }) {
  const sols = whereAgentWorks(agent.name)
  const flows = AUTOMATIONS.filter((a) => a.status !== "archived" && a.agents.includes(agent.name))
  const types = requestTypesFor(agent).filter((t) => t.stage !== "Learn").slice(0, 6)

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-[13px] text-muted-foreground">
          {agent.name} works in {sols.length} {sols.length === 1 ? "solution" : "solutions"} and {flows.length} {flows.length === 1 ? "workflow" : "workflows"}.
        </span>
        <Button size="sm" asChild>
          <Link href={activityForAgent(agent.name)}>
            See all its activity <ArrowRight />
          </Link>
        </Button>
      </div>

      {sols.length ? (
        <section className="flex flex-col gap-2.5">
          <h3 className="flex items-center gap-2 font-medium">
            <Layers3 className="size-4 text-muted-foreground" /> Solutions, working with other agents
          </h3>
          {sols.map(({ solution: s, parts }) => {
            const others = agentsIn(s).filter((a) => a !== agent.name)
            return (
              <Card key={s.id} className="gap-3 px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-col gap-0.5">
                    <Link href={`/workflows/solutions/${s.id}`} className="font-semibold hover:underline">
                      {s.name}
                    </Link>
                    <span className="text-[13px] text-muted-foreground">{s.desc}</span>
                  </div>
                  <Link href={`/workflows/solutions/${s.id}`} className="inline-flex items-center gap-1 text-[13px] font-medium text-blue-600 hover:underline dark:text-blue-400">
                    See how it fits <ArrowRight className="size-3.5" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-3 text-sm md:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Its part</span>
                    {parts.map((p) => (
                      <Link key={p.id} href={`/workflows/solutions/${s.id}?part=${p.id}`} className="hover:underline">
                        <b className="font-semibold tabular-nums">{p.n}.</b> {p.name} <span className="text-muted-foreground">· {p.does}</span>
                      </Link>
                    ))}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Works with</span>
                    {others.length ? (
                      others.map((a) => (
                        <span key={a} className="flex items-center gap-2">
                          <Bot className="size-3.5 text-muted-foreground" />
                          {a}
                          <Link href={activityForAgent(a)} className="ml-auto text-[13px] font-medium text-blue-600 hover:underline dark:text-blue-400">
                            Activity
                          </Link>
                        </span>
                      ))
                    ) : (
                      <span className="text-muted-foreground">No other agents. The rest of the steps run on their own.</span>
                    )}
                  </div>
                </div>
              </Card>
            )
          })}
        </section>
      ) : null}

      {flows.length ? (
        <section className="flex flex-col gap-2.5">
          <h3 className="flex items-center gap-2 font-medium">
            <Workflow className="size-4 text-muted-foreground" /> Workflows that use it
          </h3>
          <Card className="gap-0 py-0">
            <ul className="divide-y">
              {flows.map((f) => {
                const others = f.agents.split(", ").filter((a) => a !== agent.name && a !== "No agent")
                return (
                  <li key={f.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                    <span className="flex min-w-0 flex-1 flex-col">
                      {f.href ? (
                        <Link href={f.href} className="font-medium hover:underline">
                          {f.name}
                        </Link>
                      ) : (
                        <span className="font-medium">{f.name}</span>
                      )}
                      <span className="text-[13px] text-muted-foreground">
                        {f.trigger}
                        {others.length ? ` · works with ${others.join(", ")}` : ""}
                      </span>
                    </span>
                    <span className="text-[13px] text-muted-foreground">{f.last}</span>
                  </li>
                )
              })}
            </ul>
          </Card>
        </section>
      ) : null}

      {types.length ? (
        <section className="flex flex-col gap-2.5">
          <h3 className="font-medium">Situations it handles</h3>
          <Card className="gap-0 py-0">
            <ul className="divide-y">
              {types.map((t) => (
                <li key={t.name} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                  <span className="flex-1">{t.name}</span>
                  <StageBadge stage={t.stage} />
                  <Link href={activityForAgent(agent.name, t.name)} className="w-24 text-right text-[13px] font-medium text-blue-600 hover:underline dark:text-blue-400">
                    See activity
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      ) : null}
    </div>
  )
}
