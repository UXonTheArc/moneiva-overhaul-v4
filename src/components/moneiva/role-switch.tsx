"use client"

import { Building2, Check, UserRound } from "lucide-react"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ROLE_HINT, ROLE_LABEL, setRole, useRole, type Role } from "@/lib/moneiva/roles"

const ICON = { internal: Building2, external: UserRound }

function pick(r: Role) {
  setRole(r)
  toast(`Viewing as ${ROLE_LABEL[r].toLowerCase()}`, {
    description: r === "internal" ? "You see every building option, including the AI underneath." : "You see what a client sees: build with AI and templates.",
  })
}

/** "View as" choices, for any account menu. */
export function RoleMenuItems() {
  const role = useRole()
  return (
    <>
      <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">View as</DropdownMenuLabel>
      {(["internal", "external"] as Role[]).map((r) => {
        const Icon = ICON[r]
        return (
          <DropdownMenuItem key={r} onSelect={() => pick(r)} className="items-start">
            <Icon className="mt-0.5" />
            <span className="flex flex-1 flex-col">
              <span>{ROLE_LABEL[r]}</span>
              <span className="text-xs text-muted-foreground">{ROLE_HINT[r]}</span>
            </span>
            {role === r ? <Check className="mt-0.5" /> : null}
          </DropdownMenuItem>
        )
      })}
    </>
  )
}

/** A small pill in the top bar that says whose view this is, and switches it. Handy in a demo. */
export function RoleChip({ className }: { className?: string }) {
  const role = useRole()
  const Icon = ICON[role]
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition hover:bg-muted",
          role === "external" ? "border-violet-300 bg-violet-50 text-violet-800 dark:border-violet-800 dark:bg-violet-950 dark:text-violet-200" : "text-muted-foreground",
          className
        )}
        aria-label={`Viewing as ${ROLE_LABEL[role]}. Change`}
      >
        <Icon className="size-3.5" />
        {ROLE_LABEL[role]}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <RoleMenuItems />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
