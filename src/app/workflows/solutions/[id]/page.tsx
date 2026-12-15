import { notFound } from "next/navigation"
import { Suspense } from "react"

import { SolutionDetail } from "@/components/moneiva/agents/solution-detail"
import { Page } from "@/components/moneiva/page-header"
import { SOLUTIONS, solutionById } from "@/lib/moneiva/solutions-data"

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>

export function generateStaticParams() {
  return SOLUTIONS.map((s) => ({ id: s.id }))
}

async function Content({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SearchParams }) {
  const { id } = await params
  const sp = await searchParams
  const s = solutionById(id)
  if (!s) notFound()
  const part = typeof sp.part === "string" ? sp.part : undefined
  return <SolutionDetail key={id + (part ?? "")} s={s} focus={part} />
}

export default function SolutionPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SearchParams }) {
  return (
    <Page title="Solution">
      <Suspense>
        <Content params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  )
}
