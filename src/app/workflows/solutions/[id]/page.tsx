import { redirect } from "next/navigation"
import { Suspense } from "react"

import { MULTI_FLOWS } from "@/lib/moneiva/workflow-parts-data"

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>

export function generateStaticParams() {
  return MULTI_FLOWS.map((s) => ({ id: s.id }))
}

// Solutions were folded into workflows with parts. Old links land on the workflow.
async function Go({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SearchParams }) {
  const { id } = await params
  const sp = await searchParams
  const part = typeof sp.part === "string" ? `?part=${encodeURIComponent(sp.part)}` : ""
  redirect(`/workflows/${id}${part}`)
  return null
}

export default function OldSolutionPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SearchParams }) {
  return (
    <Suspense>
      <Go params={params} searchParams={searchParams} />
    </Suspense>
  )
}
