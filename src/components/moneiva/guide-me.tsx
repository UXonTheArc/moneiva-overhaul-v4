"use client"

import { usePathname } from "next/navigation"
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { ArrowLeft, ArrowRight, Route, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { tourFor, type TourAction, type TourStep, type TourTarget } from "@/lib/moneiva/page-tours"

const PAD = 8
const CARD_W = 340

function visible(el: Element) {
  const r = el.getBoundingClientRect()
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden"
}

/** Finds a step's element on the page, or null if it isn't there. */
function find(t?: TourTarget): HTMLElement | null {
  if (!t) return null
  const main =
    t.scope === "sheet"
      ? ([...document.querySelectorAll('[data-slot="sheet-content"], [role="dialog"]:not([data-tour])')].find(visible) ?? null)
      : (document.querySelector("main") ?? document.body)
  if (!main) return null
  let el: Element | null = null
  if (t.sel && main.matches(t.sel)) {
    el = main
  } else if (t.sel) {
    const all = [...main.querySelectorAll(t.sel)].filter(visible)
    el = (t.last ? all[all.length - 1] : all[0]) ?? null
  } else {
    const norm = (s: string | null) => (s ?? "").replace(/\s+/g, "").toLowerCase()
    const want = norm(t.text ?? "")
    const hits = [...main.querySelectorAll(t.tag ?? "*")].filter((e) => visible(e) && norm(e.textContent).startsWith(want))
    // The smallest match is the element that actually holds the text.
    el = hits.sort((a, b) => a.getBoundingClientRect().width * a.getBoundingClientRect().height - b.getBoundingClientRect().width * b.getBoundingClientRect().height)[0] ?? null
  }
  if (el && t.up) el = el.closest(t.up) ?? el
  for (let i = 0; el && i < (t.parents ?? 0); i++) el = el.parentElement ?? el
  return el as HTMLElement | null
}

/** Clicks like a person would: Radix tabs switch on mousedown, rows and buttons on click. */
function press(el: HTMLElement) {
  const opts = { bubbles: true, cancelable: true, button: 0 }
  el.dispatchEvent(new PointerEvent("pointerdown", opts))
  el.dispatchEvent(new MouseEvent("mousedown", opts))
  el.dispatchEvent(new PointerEvent("pointerup", opts))
  el.dispatchEvent(new MouseEvent("mouseup", opts))
  el.click()
}

function sheetOpen() {
  return [...document.querySelectorAll('[data-slot="sheet-content"]')].some(visible)
}

/** Runs a step's actions one after another, then calls done. Returns a cancel function. */
function act(actions: TourAction[] | undefined, done: () => void) {
  const timers: ReturnType<typeof setTimeout>[] = []
  let wait = 0
  for (const a of actions ?? []) {
    timers.push(
      setTimeout(() => {
        if ("close" in a) {
          if (sheetOpen()) document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
        } else {
          const el = find(a.click)
          if (el && !(el.getAttribute("role") === "tab" && el.getAttribute("data-state") === "active")) press(el)
        }
      }, wait)
    )
    wait += 380
  }
  timers.push(setTimeout(done, wait))
  return () => timers.forEach(clearTimeout)
}

/** Top bar button. Starts a guided overlay tour of the current page. */
export function GuideMeButton({ className }: { className?: string }) {
  const path = usePathname()
  const [on, setOn] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setOn(true)}
        className={cn(
          "group inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-background px-3 text-[13px] font-medium text-foreground transition-all duration-300 hover:border-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950",
          className
        )}
      >
        <Route className="size-3.5 text-blue-600 transition-transform duration-500 group-hover:translate-x-0.5 dark:text-blue-400" />
        Guide me
      </button>
      {on ? (
        <Tour
          key={path}
          steps={tourFor(path)}
          onClose={() => {
            setOn(false)
            if (sheetOpen()) document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
          }}
        />
      ) : null}
    </>
  )
}

function Tour({ steps: all, onClose }: { steps: TourStep[]; onClose: () => void }) {
  // Keep the steps whose target is on the page now, plus steps that open something first (a sheet, a tab).
  const steps = useMemo(() => all.filter((s) => !s.target || s.before || s.target.scope === "sheet" || find(s.target)), [all])
  const [ready, setReady] = useState(-1)
  const [i, setI] = useState(0)
  const [rect, setRect] = useState<DOMRect | null>(null)
  const step = steps[i]
  const shield = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = shield.current
    if (!el) return
    const stop = (e: Event) => e.stopPropagation()
    el.addEventListener("pointerdown", stop)
    return () => el.removeEventListener("pointerdown", stop)
  })

  const measure = useCallback(() => {
    const el = find(step?.target)
    const extra = step?.with ? find(step.with) : null
    if (!el) return setRect(null)
    const r = el.getBoundingClientRect()
    if (!extra) return setRect(r)
    // The highlight covers both: e.g. the selected tab and the panel it shows.
    const e = extra.getBoundingClientRect()
    const left = Math.min(r.left, e.left)
    const top = Math.min(r.top, e.top)
    setRect(new DOMRect(left, top, Math.max(r.right, e.right) - left, Math.max(r.bottom, e.bottom) - top))
  }, [step])

  useLayoutEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = []
    // Leaving the sheet: close it if this step doesn't live in one.
    const leaving = step && step.target?.scope !== "sheet" && !step.before?.some((a) => "click" in a && a.click.sel === "main tbody tr")
    const actions = [...(leaving && sheetOpen() ? [{ close: true } as const] : []), ...(step?.before ?? [])]
    const cancel = act(actions, () => {
      const el = find(step?.target)
      if (el) {
        const r = el.getBoundingClientRect()
        if (r.top < 80 || r.bottom > window.innerHeight - 40) el.scrollIntoView({ block: r.height > window.innerHeight * 0.6 ? "start" : "center", behavior: "smooth" })
      }
      measure()
      setReady(i)
      timers.push(setTimeout(measure, 450), setTimeout(measure, 900))
    })
    return () => {
      cancel()
      timers.forEach(clearTimeout)
    }
  }, [step, measure, i])

  useEffect(() => {
    window.addEventListener("resize", measure)
    window.addEventListener("scroll", measure, true)
    const key = (e: KeyboardEvent) => {
      if (!e.isTrusted) return
      if (e.key === "Escape") onClose()
      if (e.key === "ArrowRight") setI((x) => Math.min(x + 1, steps.length - 1))
      if (e.key === "ArrowLeft") setI((x) => Math.max(x - 1, 0))
    }
    window.addEventListener("keydown", key)
    return () => {
      window.removeEventListener("resize", measure)
      window.removeEventListener("scroll", measure, true)
      window.removeEventListener("keydown", key)
    }
  }, [measure, onClose, steps.length])

  if (!step) return null
  const last = i === steps.length - 1

  // Card goes below the highlight, or above if there's no room, or beside it for very tall targets.
  let pos: React.CSSProperties = { top: "50%", left: "50%", transform: "translate(-50%, -50%)" }
  if (rect) {
    const vw = window.innerWidth
    const vh = window.innerHeight
    const left = Math.min(Math.max(16, rect.left), vw - CARD_W - 16)
    if (rect.bottom + PAD + 220 < vh) pos = { top: rect.bottom + PAD + 12, left }
    else if (rect.top - PAD - 220 > 0) pos = { top: rect.top - PAD - 12, left, transform: "translateY(-100%)" }
    else if (rect.right + CARD_W + 40 < vw) pos = { top: Math.max(16, Math.min(rect.top, vh - 260)), left: rect.right + PAD + 12 }
    else if (rect.left - CARD_W - 40 > 0) pos = { top: Math.max(16, Math.min(rect.top + 80, vh - 260)), left: rect.left - PAD - 12 - CARD_W }
    else pos = { bottom: 24, left: vw / 2 - CARD_W / 2 }
  }

  return createPortal(
    <div
      ref={shield}
      data-tour
      className="pointer-events-auto fixed inset-0 z-[100]"
      role="dialog"
      aria-modal="true"
      aria-label={`Guide: ${step.title}`}
    >
      {/* Click outside the card to close. */}
      <button type="button" aria-label="Close guide" className="absolute inset-0 cursor-default" onClick={onClose} />
      {rect ? (
        <div
          aria-hidden
          className="pointer-events-none absolute rounded-xl ring-2 ring-[#2f6fd0] transition-all duration-300 ease-out"
          style={{
            top: rect.top - PAD,
            left: rect.left - PAD,
            width: rect.width + PAD * 2,
            height: rect.height + PAD * 2,
            boxShadow: "0 0 0 9999px rgba(15, 23, 42, 0.55)",
          }}
        />
      ) : (
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-slate-900/55 transition-opacity" />
      )}
      <div
        className={cn(
          "absolute flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-2xl transition-all duration-300 ease-out dark:bg-zinc-900",
          ready !== i && "opacity-0"
        )}
        style={{ width: CARD_W, ...pos }}
      >
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-semibold tracking-wide text-[#2f6fd0] uppercase">
            Step {i + 1} of {steps.length}
          </span>
          <button type="button" aria-label="Close guide" onClick={onClose} className="grid size-7 place-items-center rounded-full text-muted-foreground hover:bg-muted">
            <X className="size-4" />
          </button>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-[19px] leading-snug font-bold tracking-tight text-[#1d1d1f] dark:text-gray-50">{step.title}</span>
          <span className="text-[15px] leading-relaxed text-muted-foreground">{step.body}</span>
        </div>
        <div className="flex items-center gap-2 pt-1">
          <span className="flex gap-1">
            {steps.map((_, j) => (
              <i key={j} className={cn("size-1.5 rounded-full bg-zinc-300 transition-colors dark:bg-zinc-600", j === i && "w-4 bg-[#2f6fd0] dark:bg-[#2f6fd0]")} />
            ))}
          </span>
          <span className="ml-auto flex gap-1.5">
            {i > 0 ? (
              <Button size="sm" variant="ghost" onClick={() => setI(i - 1)}>
                <ArrowLeft /> Back
              </Button>
            ) : (
              <Button size="sm" variant="ghost" onClick={onClose}>
                Skip
              </Button>
            )}
            <Button size="sm" className="bg-[#2f6fd0] hover:bg-[#2f6fd0]/90" onClick={() => (last ? onClose() : setI(i + 1))}>
              {last ? "Done" : "Next"} {last ? null : <ArrowRight />}
            </Button>
          </span>
        </div>
      </div>
    </div>,
    document.body
  )
}
