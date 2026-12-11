import { notFound } from "next/navigation"
import { Suspense } from "react"

import { SimpleWorkflow } from "@/components/moneiva/agents/simple-workflow"
import { Page } from "@/components/moneiva/page-header"
import { AUTOMATIONS, SIMPLE_FLOWS } from "@/lib/moneiva/automations-data"

export function generateStaticParams() {
  return Object.keys(SIMPLE_FLOWS).map((id) => ({ id }))
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const row = AUTOMATIONS.find((a) => a.id === id)
  const flow = SIMPLE_FLOWS[id]
  if (!row || !flow) notFound()
  return <SimpleWorkflow row={row} flow={flow} />
}

export default function WorkflowPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Page title="Workflow">
      <Suspense>
        <Content params={params} />
      </Suspense>
    </Page>
  )
}
