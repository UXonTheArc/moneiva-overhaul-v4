import { notFound } from "next/navigation"
import { Suspense } from "react"

import { PartCanvas } from "@/components/moneiva/agents/part-canvas"
import { Page } from "@/components/moneiva/page-header"
import { MULTI_FLOWS, multiFlowById } from "@/lib/moneiva/workflow-parts-data"

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>
type Params = Promise<{ id: string; part: string }>

export function generateStaticParams() {
  return MULTI_FLOWS.flatMap((m) => m.parts.map((p) => ({ id: m.id, part: p.id })))
}

async function Content({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { id, part } = await params
  const sp = await searchParams
  const flow = multiFlowById(id)
  const p = flow?.parts.find((x) => x.id === part)
  if (!flow || !p) notFound()
  return <PartCanvas key={p.id} flow={flow} part={p} startEditing={sp.edit === "1"} />
}

/** One part of a workflow with parts, on its own canvas. */
export default function PartPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  return (
    <Page title="Workflow part">
      <Suspense>
        <Content params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  )
}
