"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowRight, ChevronDown, FileText, Loader, Mail, Plus, Upload } from "lucide-react"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { FACT_COUNT, NEW_DOC } from "@/lib/moneiva/playbook-data"
import { INBOXES, scopeLine, type InboxSource } from "@/lib/moneiva/inbox-sources-data"
import { DocumentsTab, useDocRows } from "./documents-tab"
import { InboxDialog, State } from "./sources"

/**
 * Training opens on what the Operator learns from: Inboxes and Documents.
 * Each is an expander. Closed, it shows a one-line summary and its main button (Add inbox, Upload documents),
 * so the page stays short. Open, it shows the details: every inbox grouped by the agent that answers it,
 * or the full document list, where each document opens to the facts it learned.
 */
export function LearnsFrom({ initialDocsOpen = false, initialDoc = null }: { initialDocsOpen?: boolean; initialDoc?: string | null }) {
  const [inboxes, setInboxes] = useState<InboxSource[]>(INBOXES)
  const [edit, setEdit] = useState<InboxSource | "new" | null>(null)
  const [inboxOpen, setInboxOpen] = useState(false)
  const [docsOpen, setDocsOpen] = useState(initialDocsOpen)
  const [openDoc, setOpenDoc] = useState<string | null>(initialDoc)
  const { rows, upload } = useDocRows((name) => {
    setDocsOpen(true)
    setOpenDoc(name)
  })
  // Deep link (/training?tab=documents): open Documents and bring it into view.
  useEffect(() => {
    if (initialDocsOpen) document.getElementById("documents")?.scrollIntoView({ block: "start" })
  }, [initialDocsOpen])
  const agents = [...new Set(inboxes.map((i) => i.agent))]
  const reading = inboxes.filter((i) => i.state === "reading").length
  const threads = inboxes.reduce((n, i) => n + i.read, 0)
  const facts = FACT_COUNT + (rows.some((r) => r.name === NEW_DOC.name && r.state === "Read") ? NEW_DOC.facts.length : 0)
  const docsReading = rows.filter((d) => d.state !== "Read").length

  return (
    <section className="flex flex-col gap-3">
      <Expander
        id="inboxes"
        open={inboxOpen}
        onOpenChange={setInboxOpen}
        icon={<Mail className="size-[18px]" />}
        title="Inboxes"
        summary={
          <>
            {inboxes.length} connected · {threads.toLocaleString()} threads read ·{" "}
            {agents.length === 1 ? `all answered by ${agents[0]}` : `answered by ${agents.length} agents`}
            {reading ? <Reading n={reading} /> : null}
          </>
        }
        peek={inboxes.map((i) => i.address).join(", ")}
        action={
          <Button size="sm" onClick={() => setEdit("new")}>
            <Plus /> Add inbox
          </Button>
        }
      >
        {agents.map((agent) => {
          const list = inboxes.filter((i) => i.agent === agent)
          return (
            <div key={agent} className="flex flex-col">
              <Link
                href={list[0].agentHref}
                className="flex items-center gap-2 bg-muted/40 px-[18px] py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                Answered by {agent} <span className="font-normal">· learning agent</span>
                <ArrowRight className="size-3" />
              </Link>
              <ul className="divide-y">
                {list.map((i) => (
                  <li key={i.address}>
                    <button type="button" onClick={() => setEdit(i)} className="flex w-full items-center gap-3 px-[18px] py-3 text-left hover:bg-muted/40">
                      <span className="grid size-9 flex-none place-items-center rounded-lg bg-indigo-50 text-blue-800 dark:bg-indigo-950 dark:text-blue-200">
                        <Mail className="size-4" />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="flex flex-wrap items-center gap-x-2">
                          <span className="font-medium">{i.address}</span>
                          <span className="text-xs text-muted-foreground">{i.provider}</span>
                        </span>
                        <span className="truncate text-[13px] text-muted-foreground">{scopeLine(i)}</span>
                        {i.state === "reading" && i.total ? (
                          <span className="mt-1 flex items-center gap-2">
                            <span className="h-1.5 w-40 overflow-hidden rounded-full bg-muted">
                              <span className="block h-full rounded-full bg-blue-600" style={{ width: `${(i.read / i.total) * 100}%` }} />
                            </span>
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {i.read.toLocaleString()} of {i.total.toLocaleString()}
                            </span>
                          </span>
                        ) : null}
                      </span>
                      <State i={i} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </Expander>

      <Expander
        id="documents"
        open={docsOpen}
        onOpenChange={setDocsOpen}
        icon={<FileText className="size-[18px]" />}
        title="Documents"
        summary={
          <>
            {rows.length} documents · {facts} facts learned
            {docsReading ? <Reading n={docsReading} /> : null}
          </>
        }
        peek={rows.map((d) => d.name).join(", ")}
        action={
          <Button size="sm" onClick={upload}>
            <Upload /> Upload documents
          </Button>
        }
      >
        <div className="flex flex-col gap-3 px-[18px] py-4">
          <span className="text-[13px] text-muted-foreground">
            What the Operator read to learn your business. Open a document to see each fact it learned, and fix anything that&apos;s wrong.
          </span>
          <DocumentsTab rows={rows} openDoc={openDoc} setOpenDoc={setOpenDoc} onUpload={upload} />
        </div>
      </Expander>

      <InboxDialog
        target={edit}
        onOpenChange={(o) => !o && setEdit(null)}
        onSave={(i, isNew) => {
          setInboxes((all) => (isNew ? [...all, i] : all.map((x) => (x.address === i.address ? i : x))))
          setEdit(null)
          if (isNew) setInboxOpen(true)
          toast.success(isNew ? `${i.address} connected` : `${i.address} updated`, {
            description: i.scope === "new" ? "It starts learning from the next email." : "New threads show up under Check first as they're read.",
          })
        }}
      />
    </section>
  )
}

function Reading({ n }: { n: number }) {
  return (
    <span className="text-blue-700 dark:text-blue-300">
      {" "}· <Loader className="inline size-3 animate-spin align-[-1px]" /> {n} still reading
    </span>
  )
}

/** A card that shows a summary line and its main button when closed, and its details when open. */
function Expander({
  id,
  open,
  onOpenChange,
  icon,
  title,
  summary,
  peek,
  action,
  children,
}: {
  id: string
  open: boolean
  onOpenChange: (o: boolean) => void
  icon: React.ReactNode
  title: string
  summary: React.ReactNode
  peek: string
  action: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <Collapsible open={open} onOpenChange={onOpenChange} asChild>
      <Card id={id} className="scroll-mt-20 gap-0 py-0">
        <div className="flex flex-wrap items-center gap-3 px-[18px] py-3.5">
          <CollapsibleTrigger className="flex min-w-0 flex-[1_1_320px] items-center gap-3 text-left" aria-label={`${open ? "Hide" : "Show"} ${title.toLowerCase()}`}>
            <span className="grid size-9 flex-none place-items-center rounded-lg bg-indigo-50 text-blue-800 dark:bg-indigo-950 dark:text-blue-200">{icon}</span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-medium">{title}</span>
              <span className="text-[13px] text-muted-foreground">{summary}</span>
              {!open ? <span className="truncate text-xs text-muted-foreground/80">{peek}</span> : null}
            </span>
          </CollapsibleTrigger>
          <div className="flex items-center gap-1.5">
            {action}
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="sm" className="text-muted-foreground">
                {open ? "Hide" : "Show all"}
                <ChevronDown className={cn("transition-transform", open && "rotate-180")} />
              </Button>
            </CollapsibleTrigger>
          </div>
        </div>
        <CollapsibleContent className="border-t">{children}</CollapsibleContent>
      </Card>
    </Collapsible>
  )
}
