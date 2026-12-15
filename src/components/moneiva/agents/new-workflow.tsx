"use client"

import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { ArrowLeft, ArrowRight, Bot, Check, FilePlus2, Link2, Loader, Sparkles } from "lucide-react"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { AUTOMATIONS } from "@/lib/moneiva/automations-data"
import { SUGGESTION, TEMPLATES, type Template } from "@/lib/moneiva/workflow-parts-data"

export type Made = { name: string; ids: string[] }
type Step = "pick" | "scratch" | "recipe" | "group" | "building"

/**
 * New workflow, three ways in: start from scratch, start from a template (every part built and wired for you),
 * or combine workflows you already have into one workflow with parts.
 */
export function NewWorkflowDialog({
  open,
  onOpenChange,
  startWith,
  onMade,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  startWith?: "group"
  onMade: (m: Made) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px]">{open ? <Flow startWith={startWith} onDone={() => onOpenChange(false)} onMade={onMade} /> : null}</DialogContent>
    </Dialog>
  )
}

function Flow({ startWith, onDone, onMade }: { startWith?: "group"; onDone: () => void; onMade: (m: Made) => void }) {
  const router = useRouter()
  const [step, setStep] = useState<Step>(startWith ?? "pick")
  const [recipe, setRecipe] = useState<Template>(TEMPLATES[0])
  const [picked, setPicked] = useState<string[]>(startWith === "group" ? SUGGESTION.ids : [])
  const [name, setName] = useState(startWith === "group" ? SUGGESTION.name : "")
  const [built, setBuilt] = useState(0)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const build = () => {
    setStep("building")
    recipe.parts.forEach((_, i) =>
      timers.current.push(
        setTimeout(() => {
          setBuilt(i + 1)
          if (i === recipe.parts.length - 1)
            timers.current.push(
              setTimeout(() => {
                onDone()
                if (recipe.builds) router.push(`/workflows/${recipe.builds}`)
                toast.success(`${name || recipe.name} is ready`, {
                  description: `${recipe.parts.length} parts built and wired together. It starts Off; turn it on when you're ready.`,
                })
              }, 700)
            )
        }, 600 * (i + 1))
      )
    )
  }

  const flows = AUTOMATIONS.filter((a) => a.status !== "archived" && !a.parts)
  const suggestionOn = SUGGESTION.ids.every((id) => picked.includes(id))

  if (step === "pick")
    return (
      <>
        <DialogHeader>
          <DialogTitle>New workflow</DialogTitle>
          <DialogDescription>Start small. If the job grows, add parts on the same canvas: one on its own schedule, or one that runs once for each item another part finds.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-3">
          <Choice icon={<FilePlus2 />} title="Start from scratch" sub="A blank canvas with one part. Add steps and more parts as you go." onClick={() => setStep("scratch")} />
          <Choice icon={<Sparkles />} title="Start from a template" sub="Every part is built and wired for you, in the right order." onClick={() => setStep("recipe")} />
          <Choice icon={<Link2 />} title="Combine workflows you have" sub="Workflows that already work together become parts of one workflow." onClick={() => setStep("group")} />
        </div>
      </>
    )

  if (step === "recipe")
    return (
      <>
        <DialogHeader>
          <DialogTitle>Start from a template</DialogTitle>
          <DialogDescription>Each template builds one workflow with its parts already connected, in the right order. It starts Off.</DialogDescription>
        </DialogHeader>
        <div role="radiogroup" aria-label="Templates" className="flex max-h-[50vh] flex-col gap-2 overflow-y-auto">
          {TEMPLATES.map((r) => {
            const on = recipe.id === r.id
            return (
              <button
                key={r.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => {
                  setRecipe(r)
                  setName("")
                }}
                className={cn("flex flex-col gap-1.5 rounded-lg border px-4 py-3 text-left", on && "border-blue-600 ring-1 ring-blue-600")}
              >
                <span className="flex items-center gap-2 font-medium">
                  {r.name}
                  {r.popular ? <span className="rounded-md bg-indigo-50 px-1.5 text-[11px] font-medium text-blue-800 dark:bg-indigo-950 dark:text-blue-200">Popular</span> : null}
                </span>
                <span className="text-[13px] text-muted-foreground">{r.does}</span>
                <span className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
                  {r.parts.map((w, i) => (
                    <span key={w} className="inline-flex items-center gap-1">
                      {i ? <ArrowRight className="size-3" /> : null}
                      <span className="rounded border bg-background px-1.5 py-0.5">{w}</span>
                    </span>
                  ))}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Bot className="size-3" /> {r.agents.join(", ")}
                </span>
              </button>
            )
          })}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="sol-name">Name</Label>
          <Input id="sol-name" placeholder={recipe.name} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setStep("pick")}>
            <ArrowLeft /> Back
          </Button>
          <Button onClick={() => (recipe.builds ? build() : toast("This template isn't part of the mockup yet. Try Group BOLs by carrier."))}>
            Build {recipe.parts.length} parts
          </Button>
        </DialogFooter>
      </>
    )

  if (step === "building")
    return (
      <>
        <DialogHeader>
          <DialogTitle>Building {name || recipe.name}</DialogTitle>
          <DialogDescription>Each part is made, then connected to the one before it.</DialogDescription>
        </DialogHeader>
        <ol className="flex flex-col gap-2">
          {recipe.parts.map((w, i) => {
            const done = i < built
            const doing = i === built
            return (
              <li key={w} className={cn("flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors", done && "border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-950")}>
                <span className={cn("grid size-6 place-items-center rounded-full bg-muted text-xs font-semibold", done && "bg-green-600 text-white", doing && "bg-blue-600 text-white")}>
                  {done ? <Check className="size-3.5" /> : doing ? <Loader className="size-3.5 animate-spin" /> : i + 1}
                </span>
                <span className="flex-1 text-sm font-medium">{w}</span>
                <span className="text-xs text-muted-foreground">{done ? (i ? `Connected to ${i}` : "Made") : doing ? "Making" : ""}</span>
              </li>
            )
          })}
        </ol>
      </>
    )

  if (step === "scratch")
    return (
      <>
        <DialogHeader>
          <DialogTitle>Start from scratch</DialogTitle>
          <DialogDescription>You get a canvas with one part. Add its steps, then add more parts if the job needs them.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="wf-name">Name</Label>
          <Input id="wf-name" autoFocus placeholder="Chase missing PODs" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setStep("pick")}>
            <ArrowLeft /> Back
          </Button>
          <Button
            disabled={!name.trim()}
            onClick={() => {
              onDone()
              toast(`${name.trim()} would open on a blank canvas`, { description: "A blank canvas isn't part of this mockup. Open Grouping BOLs and press Edit canvas to see editing." })
            }}
          >
            Create workflow
          </Button>
        </DialogFooter>
      </>
    )

  // Combine workflows you already have into one
  return (
    <>
      <DialogHeader>
        <DialogTitle>Combine workflows you have</DialogTitle>
        <DialogDescription>Each workflow you pick becomes a part of one workflow. They keep their steps and their starts.</DialogDescription>
      </DialogHeader>
      <ul className="flex max-h-[40vh] flex-col divide-y overflow-y-auto rounded-lg border">
        {flows.map((f) => (
          <li key={f.id}>
            <label className="flex cursor-pointer items-center gap-3 px-3.5 py-2.5 hover:bg-muted/40">
              <Checkbox checked={picked.includes(f.id)} onCheckedChange={(c) => setPicked((p) => (c === true ? [...p, f.id] : p.filter((x) => x !== f.id)))} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-medium">{f.name}</span>
                <span className="truncate text-xs text-muted-foreground">{f.trigger}</span>
              </span>
              {SUGGESTION.ids.includes(f.id) ? <span className="text-[11px] font-medium text-blue-700 dark:text-blue-300">Works with another</span> : null}
            </label>
          </li>
        ))}
      </ul>
      {picked.length > 1 ? (
        <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-[13px] text-blue-900 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-100">
          <Link2 className="mt-0.5 size-4 flex-none" />
          {suggestionOn ? `How they connect: ${SUGGESTION.why}` : "Moneiva didn't find a connection between these. You can still combine them to turn them on and off together."}
        </div>
      ) : null}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="grp-name">Name</Label>
        <Input id="grp-name" placeholder="Late loads" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <DialogFooter>
        {!startWith ? (
          <Button variant="ghost" onClick={() => setStep("pick")}>
            <ArrowLeft /> Back
          </Button>
        ) : null}
        <Button
          disabled={picked.length < 2}
          onClick={() => {
            const n = name.trim() || "New workflow"
            onMade({ name: n, ids: picked })
            onDone()
            toast.success(`${n} created`, { description: `${picked.length} workflows are now parts of one workflow. They keep running as before.` })
          }}
        >
          <Link2 /> Combine {picked.length || ""} workflows
        </Button>
      </DialogFooter>
    </>
  )
}

function Choice({ icon, title, sub, onClick }: { icon: React.ReactNode; title: string; sub: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex flex-col gap-2 rounded-xl border px-4 py-4 text-left transition hover:border-blue-600 hover:shadow-sm">
      <span className="grid size-9 place-items-center rounded-lg bg-indigo-50 text-blue-800 dark:bg-indigo-950 dark:text-blue-200 [&_svg]:size-[18px]">{icon}</span>
      <span className="font-medium">{title}</span>
      <span className="text-[13px] text-muted-foreground">{sub}</span>
    </button>
  )
}
