"use client"

import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { ArrowLeft, ArrowRight, Bot, Check, Clock, FilePlus2, LayoutTemplate, Link2, Loader, PencilLine, Sparkles, Wand2 } from "lucide-react"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { AUTOMATIONS } from "@/lib/moneiva/automations-data"
import { CAN, useRole } from "@/lib/moneiva/roles"
import { SUGGESTION, TEMPLATES, multiFlowById, type Part, type Template } from "@/lib/moneiva/workflow-parts-data"

export type Made = { name: string; ids: string[] }
type Step = "pick" | "scratch" | "recipe" | "group" | "building" | "describe" | "thinking" | "plan"

const AI_FLOW = "missed-pickup-recovery"
const AI_EXAMPLES = [
  "When a pickup is missed, call the carrier to rebook it, and tell the customer the new time. If the carrier doesn't answer in 2 hours, send it to Needs you.",
  "Every morning, find loads delivered yesterday with no POD and ask the carrier for it until it arrives.",
  "When a load is running late, get a new ETA from the carrier and email the customer.",
]
const AI_STEPS = ["Reading what you asked", "Finding when it should start", "Splitting the job into parts", "Picking the agents for each part", "Wiring the parts together"]

/** Small keyword rules that stand in for the AI changing the plan. */
function changePlan(parts: Part[], ask: string): { parts: Part[]; said: string } | null {
  const a = ask.toLowerCase()
  const next = parts.map((p) => ({ ...p, steps: [...p.steps], agents: [...p.agents] }))
  const m = a.match(/every (\d+) ?min/)
  if (m || a.includes("every hour")) {
    const every = m ? `Every ${m[1]} minutes` : "Every hour"
    next[0].start = { kind: "schedule", text: `${every}, 6 AM to 8 PM` }
    next[0].steps[0] = `${every}, 6 AM to 8 PM`
    return { parts: next, said: `Part 1 now runs ${every.toLowerCase()}.` }
  }
  if (a.includes("text")) {
    const last = next[next.length - 1]
    last.name = "Tell the customer by email and text"
    last.steps.splice(2, 0, "Also text the customer's contact")
    return { parts: next, said: "Part 3 now emails and texts the customer." }
  }
  if (a.includes("approv") || a.includes("check with me") || a.includes("before")) {
    next[1].steps.splice(2, 0, "Ask a person to approve the new time first")
    return { parts: next, said: "Part 2 now asks a person to approve the new time before saving it." }
  }
  return null
}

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
  const can = CAN[useRole()]
  const [step, setStep] = useState<Step>(startWith ?? "pick")
  const [recipe, setRecipe] = useState<Template>(TEMPLATES[0])
  const [picked, setPicked] = useState<string[]>(startWith === "group" ? SUGGESTION.ids : [])
  const [name, setName] = useState(startWith === "group" ? SUGGESTION.name : "")
  const [built, setBuilt] = useState(0)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const [ask, setAsk] = useState("")
  const [thought, setThought] = useState(0)
  const [plan, setPlan] = useState<Part[]>([])
  const [change, setChange] = useState("")
  const [changes, setChanges] = useState<string[]>([])

  const think = () => {
    setStep("thinking")
    setThought(0)
    AI_STEPS.forEach((_, i) =>
      timers.current.push(
        setTimeout(() => {
          setThought(i + 1)
          if (i === AI_STEPS.length - 1)
            timers.current.push(
              setTimeout(() => {
                setPlan(multiFlowById(AI_FLOW)?.parts ?? [])
                setName((n) => n || multiFlowById(AI_FLOW)?.name || "")
                setChanges([])
                setStep("plan")
              }, 500)
            )
        }, 550 * (i + 1))
      )
    )
  }
  const applyChange = () => {
    const r = changePlan(plan, change)
    if (r) {
      setPlan(r.parts)
      setChanges((c) => [...c, r.said])
    } else {
      setChanges((c) => [...c, `Noted: "${change.trim()}". In this mockup, try "every 15 minutes", "also text them" or "check with me before saving".`])
    }
    setChange("")
  }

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
        <button
          type="button"
          onClick={() => setStep("describe")}
          className="flex items-center gap-4 rounded-xl border border-blue-600 bg-indigo-50/60 px-4 py-4 text-left ring-1 ring-blue-600 transition hover:shadow-sm dark:bg-indigo-950/40"
        >
          <span className="grid size-10 flex-none place-items-center rounded-lg bg-blue-600 text-white [&_svg]:size-5">
            <Wand2 />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="flex items-center gap-2 font-medium">
              Describe it, AI builds it
              <span className="rounded-md bg-blue-600 px-1.5 text-[11px] font-medium text-white">Recommended</span>
            </span>
            <span className="text-[13px] text-muted-foreground">Say what should happen in plain words. AI makes every part, picks the agents and wires them together. You check it before anything is created.</span>
          </span>
          <ArrowRight className="size-4 flex-none text-blue-700" />
        </button>
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Or build it yourself</p>
        {/* Clients build with AI and templates; the Moneiva team also starts from scratch or combines (see CAN in roles.ts). */}
        <div className={cn("grid gap-3", can.scratch || can.combine ? "sm:grid-cols-3" : "grid-cols-1")}>
          {can.scratch ? <Choice icon={<FilePlus2 />} title="Start from scratch" sub="A blank canvas with one part. Add steps and more parts as you go." onClick={() => setStep("scratch")} /> : null}
          <Choice icon={<LayoutTemplate />} title="Start from a template" sub="Every part is built and wired for you, in the right order." onClick={() => setStep("recipe")} />
          {can.combine ? <Choice icon={<Link2 />} title="Combine workflows you have" sub="Workflows that already work together become parts of one workflow." onClick={() => setStep("group")} /> : null}
        </div>
      </>
    )

  if (step === "describe")
    return (
      <>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wand2 className="size-5 text-blue-700" /> Describe the workflow
          </DialogTitle>
          <DialogDescription>Write it the way you&rsquo;d explain it to a new teammate: what starts it, what should happen, and what to do when something goes wrong.</DialogDescription>
        </DialogHeader>
        <Textarea
          autoFocus
          rows={5}
          aria-label="What should this workflow do?"
          placeholder="When a pickup is missed, call the carrier to rebook it…"
          value={ask}
          onChange={(e) => setAsk(e.target.value)}
        />
        <div className="flex flex-col gap-1.5">
          <span className="text-xs text-muted-foreground">Try one of these</span>
          <div className="flex flex-col gap-1.5">
            {AI_EXAMPLES.map((ex) => (
              <button key={ex} type="button" onClick={() => setAsk(ex)} className="rounded-lg border px-3 py-2 text-left text-[13px] text-muted-foreground transition hover:border-blue-600 hover:text-foreground">
                {ex}
              </button>
            ))}
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setStep("pick")}>
            <ArrowLeft /> Back
          </Button>
          <Button disabled={ask.trim().length < 12} onClick={think}>
            <Sparkles /> Build it
          </Button>
        </DialogFooter>
      </>
    )

  if (step === "thinking")
    return (
      <>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="size-5 text-blue-700" /> Building your workflow
          </DialogTitle>
          <DialogDescription className="line-clamp-2">&ldquo;{ask.trim()}&rdquo;</DialogDescription>
        </DialogHeader>
        <ol className="flex flex-col gap-2">
          {AI_STEPS.map((t, i) => {
            const done = i < thought
            const doing = i === thought
            return (
              <li key={t} className={cn("flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors", done && "border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-950")}>
                <span className={cn("grid size-6 place-items-center rounded-full bg-muted text-xs font-semibold", done && "bg-green-600 text-white", doing && "bg-blue-600 text-white")}>
                  {done ? <Check className="size-3.5" /> : doing ? <Loader className="size-3.5 animate-spin" /> : i + 1}
                </span>
                <span className={cn(!done && !doing && "text-muted-foreground")}>{t}</span>
              </li>
            )
          })}
        </ol>
      </>
    )

  if (step === "plan")
    return (
      <>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="size-5 text-blue-700" /> Here&rsquo;s what AI built
          </DialogTitle>
          <DialogDescription>{plan.length} parts, wired together. Nothing runs until you create it and turn it on. Ask for a change, or edit any part&rsquo;s canvas after.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="ai-name">Name</Label>
          <Input id="ai-name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <ol className="flex max-h-[38vh] flex-col gap-2 overflow-y-auto" aria-label="Parts">
          {plan.map((p, i) => (
            <li key={p.id} className="flex flex-col gap-1.5 rounded-lg border px-3.5 py-3">
              <span className="flex items-center gap-2">
                <span className="grid size-6 flex-none place-items-center rounded-full bg-indigo-50 text-xs font-semibold text-blue-800 dark:bg-indigo-950 dark:text-blue-200">{p.n}</span>
                <span className="flex-1 font-medium">{p.name}</span>
                {p.agents.length ? (
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Bot className="size-3" /> {p.agents.join(", ")}
                  </span>
                ) : null}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="size-3" />
                {p.start.kind === "called" ? `Started by part ${i}` : p.start.text}
                {p.calls?.length ? (
                  <>
                    <ArrowRight className="size-3" /> starts part {p.n + 1} {p.calls[0].how}
                  </>
                ) : null}
              </span>
              <ul className="ml-8 list-disc text-[13px] text-muted-foreground marker:text-muted-foreground/60">
                {p.steps.slice(1).map((st) => (
                  <li key={st}>{st}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        {changes.length ? (
          <ul className="flex flex-col gap-1">
            {changes.map((c, i) => (
              <li key={i} className="flex items-start gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-[13px] text-blue-900 dark:bg-indigo-950 dark:text-blue-100">
                <Sparkles className="mt-0.5 size-3.5 flex-none" /> {c}
              </li>
            ))}
          </ul>
        ) : null}
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (change.trim()) applyChange()
          }}
        >
          <Input aria-label="Ask for a change" placeholder="Ask for a change, e.g. also text the customer" value={change} onChange={(e) => setChange(e.target.value)} />
          <Button type="submit" variant="outline" disabled={!change.trim()}>
            Update
          </Button>
        </form>
        <DialogFooter className="sm:justify-between">
          <Button variant="ghost" onClick={() => setStep("describe")}>
            <PencilLine /> Change what I asked
          </Button>
          <Button
            onClick={() => {
              onDone()
              router.push(`/workflows/${AI_FLOW}`)
              toast.success(`${name.trim() || "Missed pickup recovery"} created`, {
                description: `${plan.length} parts built with AI. It starts Off. Open any part to check or edit its canvas, then turn it on.`,
              })
            }}
          >
            Create workflow
          </Button>
        </DialogFooter>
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
