import { useMemo } from "react"

import type { RecapData } from "@/lib/recap-render"
import { awards, recap, topMemories } from "@/lib/stats"
import { seasonEnd, useStore } from "@/lib/store"

const shortDate = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" }).toUpperCase()

export function useRecapData(): RecapData | null {
  const crew = useStore((s) => s.crew)
  const me = useStore((s) => s.me)
  const members = useStore((s) => s.members)
  const events = useStore((s) => s.events)
  const memories = useStore((s) => s.memories)
  return useMemo(() => {
    if (!crew || !me) return null
    const since = crew.seasonStart
    return {
      crewName: crew.name,
      rangeLabel: `${shortDate(new Date(since))} – ${shortDate(seasonEnd(crew))}`,
      recap: recap(events, since),
      awards: awards(members, events, since),
      memories: topMemories(memories.filter((m) => m.at >= since), 4),
      me,
    }
  }, [crew, me, members, events, memories])
}
