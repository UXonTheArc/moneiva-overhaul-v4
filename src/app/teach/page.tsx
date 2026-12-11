import { redirect } from "next/navigation"
import { Suspense } from "react"

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>

// Teach is now called Training (client's preferred term). Keep old links working.
async function Go({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(sp)) if (typeof v === "string") p.set(k, v)
  const q = p.toString()
  redirect(q ? `/training?${q}` : "/training")
  return null
}

export default function TeachRedirect({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={null}>
      <Go searchParams={searchParams} />
    </Suspense>
  )
}
