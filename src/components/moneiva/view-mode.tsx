"use client"

import { useSyncExternalStore, type ReactNode } from "react"
import { Layers, Sparkles } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * Simple / Deep dive, like a light and dark switch for detail.
 * Simple: each page leads with a plain-language summary and hides the weeds.
 * Deep dive: everything, as before. The choice is remembered on this device.
 */
export type ViewMode = "simple" | "deep"

const KEY = "moneiva-view"
const listeners = new Set<() => void>()

function read(): ViewMode {
  try {
    return localStorage.getItem(KEY) === "simple" ? "simple" : "deep"
  } catch {
    return "deep"
  }
}

function subscribe(fn: () => void) {
  listeners.add(fn)
  const onStorage = (e: StorageEvent) => e.key === KEY && fn()
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(fn)
    window.removeEventListener("storage", onStorage)
  }
}

export function useViewMode(): ViewMode {
  return useSyncExternalStore(subscribe, read, () => "deep")
}

/** Switch modes with a short animated cross-fade (View Transitions where the browser has them). */
export function setViewMode(next: ViewMode) {
  const apply = () => {
    try {
      localStorage.setItem(KEY, next)
    } catch {}
    document.documentElement.dataset.view = next
    listeners.forEach((fn) => fn())
  }
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown }
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  if (doc.startViewTransition && !reduce) {
    document.documentElement.dataset.viewTo = next
    doc.startViewTransition(apply)
  } else apply()
}

/** Only in Deep dive. */
export function Deep({ children }: { children: ReactNode }) {
  return useViewMode() === "deep" ? <>{children}</> : null
}

/** Only in Simple. */
export function Simple({ children }: { children: ReactNode }) {
  return useViewMode() === "simple" ? <>{children}</> : null
}

/** The switch in the top bar of every page. A sliding thumb, like a theme toggle. */
export function ViewModeToggle({ className }: { className?: string }) {
  const mode = useViewMode()
  const opts = [
    { v: "simple" as const, label: "Simple", icon: Sparkles },
    { v: "deep" as const, label: "Deep dive", icon: Layers },
  ]
  return (
    <div
      role="radiogroup"
      aria-label="How much detail"
      className={cn("relative inline-grid h-8 grid-cols-2 items-center rounded-full bg-muted p-[3px] text-[13px] font-medium", className)}
    >
      <span
        aria-hidden
        className={cn(
          "absolute top-[3px] bottom-[3px] left-[3px] w-[calc(50%-3px)] rounded-full bg-background shadow-sm ring-1 ring-black/5 transition-transform duration-300 ease-[cubic-bezier(0.34,1.4,0.64,1)] dark:ring-white/10",
          mode === "deep" && "translate-x-full"
        )}
      />
      {opts.map((o) => {
        const on = mode === o.v
        return (
          <button
            key={o.v}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => !on && setViewMode(o.v)}
            className={cn(
              "relative z-10 inline-flex h-full items-center justify-center gap-1.5 rounded-full px-3 transition-colors",
              on ? "text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <o.icon className={cn("size-3.5 transition-transform duration-300", on && o.v === "simple" && "rotate-12 scale-110 text-blue-600 dark:text-blue-400")} />
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
