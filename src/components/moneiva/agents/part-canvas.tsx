"use client"

import Link from "next/link"
import { useState } from "react"
import { ArrowLeft, ArrowRight, Check, Pencil } from "lucide-react"
import { toast } from "sonner"

import { PageHeader } from "@/components/moneiva/page-header"
import { Button } from "@/components/ui/button"
import { graphOf, type FNode, type NodeType } from "@/lib/moneiva/flow-nodes"
import type { MultiFlow, Part } from "@/lib/moneiva/workflow-parts-data"
import { cn } from "@/lib/utils"

import { PartGraph, StepPanel, findNode, mapList, mapNode, newNode, pathTo, removeNode } from "./flow-graph"

/**
 * One part of a workflow with parts, on its own page: the same real steps as on the whole-workflow canvas,
 * with a strip to move between parts. Handy when a part is big and you want it full screen.
 */
export function PartCanvas({ flow, part, startEditing }: { flow: MultiFlow; part: Part; startEditing?: boolean }) {
  const parts = flow.parts
  const idx = parts.findIndex((p) => p.id === part.id)
  const prev = parts[idx - 1]
  const next = parts[idx + 1]

  const [editing, setEditing] = useState(!!startEditing)
  const [nodes, setNodes] = useState<FNode[]>(() => graphOf(flow.id, part, parts))
  const [sel, setSel] = useState<string | null>(null)
  const [dirty, setDirty] = useState(false)
  const change = (fn: (g: FNode[]) => FNode[]) => {
    setNodes(fn)
    setDirty(true)
  }
  const insert = (list: string, index: number, type: NodeType) => {
    let current: FNode[] = []
    mapList(nodes, list, (l) => ((current = l), l))
    const { node, keepRest } = newNode(type, current.slice(index), part.id)
    change((g) => mapList(g, list, (l) => (keepRest ? [...l.slice(0, index), node, ...l.slice(index)] : [...l.slice(0, index), node])))
    setSel(node.id)
  }
  const selNode = sel ? findNode(nodes, sel) : undefined
  const partHref = (p: Part) => `/workflows/${flow.id}/parts/${p.id}${editing ? "?edit=1" : ""}`

  return (
    <>
      <PageHeader
        crumbs={[{ label: "Workflows", href: "/workflows" }, { label: flow.name, href: `/workflows/${flow.id}` }, { label: `Part ${part.n}` }]}
        title={`Part ${part.n}: ${part.name}`}
        description={`${part.does}. One of ${parts.length} parts of ${flow.name}.`}
        actions={
          editing ? (
            <>
              <Button
                variant="ghost"
                onClick={() => {
                  setNodes(graphOf(flow.id, part, parts))
                  setDirty(false)
                  setSel(null)
                  setEditing(false)
                }}
              >
                Discard
              </Button>
              <Button
                onClick={() => {
                  setEditing(false)
                  if (dirty) toast.success(`Part ${part.n} saved`, { description: `${flow.name} uses it from the next run.` })
                  setDirty(false)
                }}
              >
                <Check /> {dirty ? "Save part" : "Done"}
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" asChild>
                <Link href={`/workflows/${flow.id}?part=${part.id}`}>See the whole workflow</Link>
              </Button>
              <Button onClick={() => setEditing(true)}>
                <Pencil /> Edit this part
              </Button>
            </>
          )
        }
      />

      <nav aria-label="Parts" data-tour-id="parts-strip" className="flex items-center gap-1 overflow-x-auto pb-1">
        {parts.map((p, i) => (
          <span key={p.id} className="flex shrink-0 items-center gap-1">
            {i ? <ArrowRight aria-hidden className="size-3.5 text-muted-foreground" /> : null}
            <Link
              href={partHref(p)}
              aria-current={p.id === part.id ? "page" : undefined}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors",
                p.id === part.id ? "border-blue-600 bg-blue-600 font-medium text-white" : "bg-card hover:bg-muted"
              )}
            >
              <span className={cn("grid size-5 place-items-center rounded-full text-[11px] font-semibold", p.id === part.id ? "bg-white/20" : "bg-muted")}>{p.n}</span>
              <span className="max-w-[180px] truncate">{p.name}</span>
            </Link>
          </span>
        ))}
      </nav>

      {editing ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
          <Pencil className="size-4 flex-none" />
          <span>
            <b className="font-medium">Editing part {part.n}.</b> Click any step to change it. Use + between steps to add one. The other parts don&apos;t change.
          </span>
        </div>
      ) : null}

      <div className={cn("grid items-start gap-4", selNode && "lg:grid-cols-[minmax(0,1fr)_380px]")}>
        <div
          className={cn(
            "overflow-auto rounded-xl border bg-zinc-50 bg-[radial-gradient(#e4e4e7_1px,transparent_1px)] bg-size-[16px_16px] py-6 [contain:inline-size] dark:bg-zinc-900 dark:bg-[radial-gradient(#3f3f46_1px,transparent_1px)]",
            editing && "border-amber-300 dark:border-amber-800"
          )}
        >
          <div className="mx-auto w-max">
            <PartGraph nodes={nodes} parts={parts} editing={editing} selected={sel} onSelect={setSel} onInsert={insert} />
          </div>
        </div>
        {selNode ? (
          <div className="lg:sticky lg:top-4" data-tour-panel>
            <StepPanel
              key={selNode.id}
              node={selNode}
              before={pathTo(nodes, selNode.id) ?? []}
              parts={parts}
              readOnly={!editing}
              onChange={(n) => change((g) => mapNode(g, n.id, () => n))}
              onDelete={() => {
                change((g) => removeNode(g, selNode.id))
                setSel(null)
              }}
              onClose={() => setSel(null)}
            />
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {prev ? (
          <Button variant="ghost" asChild>
            <Link href={partHref(prev)}>
              <ArrowLeft /> Part {prev.n}: {prev.name}
            </Link>
          </Button>
        ) : (
          <span />
        )}
        {next ? (
          <Button variant="outline" asChild>
            <Link href={partHref(next)}>
              Next part {next.n}: {next.name} <ArrowRight />
            </Link>
          </Button>
        ) : (
          <Button variant="outline" asChild>
            <Link href={`/workflows/${flow.id}`}>
              Last part. Back to the whole workflow <ArrowRight />
            </Link>
          </Button>
        )}
      </div>
    </>
  )
}
