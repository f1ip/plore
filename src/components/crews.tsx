import { CheckIcon, PlusIcon, TicketIcon } from "lucide-react"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import { useStore } from "@/lib/store"
import { useUi } from "@/lib/ui"
import { useCrewList, useSwitchCrew } from "@/lib/use-crews"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { CreateCrew, JoinCrew } from "@/screens/welcome"

export function CrewMark({ name, active, className }: { name: string; active?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-xl font-heading text-base font-bold",
        active ? "bg-coral text-white" : "bg-muted text-foreground",
        className,
      )}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  )
}

export function CrewSwitcher({ children }: { children: React.ReactNode }) {
  const crews = useCrewList()
  const setUi = useUi((s) => s.set)
  const switchTo = useSwitchCrew()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel className="text-xs text-muted-foreground">Your crews</DropdownMenuLabel>
        {crews.map((c) => (
          <DropdownMenuItem key={c.id} className="gap-3 py-2" onSelect={() => switchTo(c)}>
            <CrewMark name={c.name} active={c.active} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{c.name}</span>
              <span className="text-xs text-muted-foreground">
                Week {c.week} · {c.members} {c.members === 1 ? "member" : "members"}
              </span>
            </span>
            {c.active && <CheckIcon className="text-coral" />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem className="gap-3" onSelect={() => setUi({ addCrew: "create" })}>
          <PlusIcon /> Start a new crew
        </DropdownMenuItem>
        <DropdownMenuItem className="gap-3" onSelect={() => setUi({ addCrew: "join" })}>
          <TicketIcon /> Join with a code
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function AddCrewOverlay() {
  const mode = useUi((s) => s.addCrew)!
  const setUi = useUi((s) => s.set)
  const knownName = useStore((s) => s.me?.name)
  const close = () => setUi({ addCrew: null })
  const done = () => {
    setUi({ addCrew: null, tab: "home" })
    window.scrollTo({ top: 0 })
    const name = useStore.getState().crew?.name
    if (name) toast.success(`Welcome to ${name}`)
  }
  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-md overflow-y-auto bg-background">
      {mode === "create" ? (
        <CreateCrew knownName={knownName} onBack={close} onDone={done} />
      ) : (
        <JoinCrew knownName={knownName} onBack={close} onDone={done} />
      )}
    </div>
  )
}
