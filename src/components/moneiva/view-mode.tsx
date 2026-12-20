"use client"

import { useEffect, useSyncExternalStore, type ReactNode } from "react"
import { Sparkles } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * "Explain this page": on ("simple"), each page leads with a plain-language summary and hides the weeds.
 * Off ("deep", the default): everything. The choice is remembered on this device.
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

/** The real page always shows, also under an explanation, so people see what is being explained. */
export function Deep({ children }: { children: ReactNode }) {
  return <>{children}</>
}

/** Only while Explain this page is on. */
export function Simple({ children }: { children: ReactNode }) {
  return useViewMode() === "simple" ? <>{children}</> : null
}

/**
 * One button in the top bar of every page: "Explain this page".
 * On, the page leads with a plain-language summary and trims to the essentials. Off (the default), the full page.
 */
export function ViewModeToggle({ className }: { className?: string }) {
  const on = useViewMode() === "simple"
  // Lets the stylesheet give the explained view the Minimal look (gray page, white rounded cards, Apple system font).
  useEffect(() => {
    document.documentElement.dataset.view = on ? "simple" : "deep"
  }, [on])
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => setViewMode(on ? "deep" : "simple")}
      className={cn(
        "group inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-all duration-300",
        on
          ? "border-blue-600 bg-blue-600 text-white shadow-[0_0_0_4px_rgb(37_99_235/0.15)] hover:bg-blue-700"
          : "border-border bg-background text-foreground hover:border-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950",
        className
      )}
    >
      <Sparkles className={cn("size-3.5 transition-transform duration-500", on ? "rotate-[20deg] scale-110" : "text-blue-600 group-hover:rotate-12 dark:text-blue-400")} />
      {on ? "Hide explanation" : "Explain this page"}
    </button>
  )
}
