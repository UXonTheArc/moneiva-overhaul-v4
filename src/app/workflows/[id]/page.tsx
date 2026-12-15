import { notFound } from "next/navigation"
import { Suspense } from "react"

import { MultiPartWorkflow } from "@/components/moneiva/agents/multi-part-workflow"
import { SimpleWorkflow } from "@/components/moneiva/agents/simple-workflow"
import { Page } from "@/components/moneiva/page-header"
import { AUTOMATIONS, SIMPLE_FLOWS } from "@/lib/moneiva/automations-data"
import { MULTI_FLOWS, multiFlowById } from "@/lib/moneiva/workflow-parts-data"

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>

export function generateStaticParams() {
  return [...Object.keys(SIMPLE_FLOWS), ...MULTI_FLOWS.map((m) => m.id)].map((id) => ({ id }))
}

async function Content({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SearchParams }) {
  const { id } = await params
  const sp = await searchParams
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined)
  // A workflow made of parts: edited, turned on and rolled back from this one page.
  const multi = multiFlowById(id)
  if (multi) {
    const part = str("part")
    return <MultiPartWorkflow key={id + (part ?? "")} s={multi} focus={part} startEditing={str("edit") === "1"} startTab={str("tab")} />
  }
  const row = AUTOMATIONS.find((a) => a.id === id)
  const flow = SIMPLE_FLOWS[id]
  if (!row || !flow) notFound()
  return <SimpleWorkflow row={row} flow={flow} />
}

export default function WorkflowPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SearchParams }) {
  return (
    <Page title="Workflow">
      <Suspense>
        <Content params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  )
}
