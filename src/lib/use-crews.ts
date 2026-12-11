import { toast } from "sonner"

import { useStore } from "@/lib/store"

export interface CrewSummary {
  id: string
  name: string
  week: number
  members: number
  active: boolean
}

/** The active crew first, then the rest in the order you joined them. */
export function useCrewList(): CrewSummary[] {
  const crew = useStore((s) => s.crew)
  const week = useStore((s) => s.week)
  const members = useStore((s) => s.members)
  const saved = useStore((s) => s.savedCrews)
  return [
    ...(crew && week ? [{ id: crew.id, name: crew.name, week: week.number, members: members.length, active: true }] : []),
    ...Object.values(saved).map((c) => ({
      id: c.crew.id,
      name: c.crew.name,
      week: c.week.number,
      members: c.members.length,
      active: false,
    })),
  ]
}

export function useSwitchCrew() {
  const switchCrew = useStore((s) => s.switchCrew)
  return (c: CrewSummary) => {
    if (c.active) return
    switchCrew(c.id)
    toast.success(`Switched to ${c.name}`)
  }
}
