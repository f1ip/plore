import { useEffect, useRef } from "react"

import { computeAchievements, profileTotals } from "@/lib/achievements"
import { allSpaces, useStore } from "@/lib/store"
import { useUi } from "@/lib/ui"

/** Watches achievement levels and queues a celebration whenever one goes up. */
export function useLevelUps() {
  const events = useStore((s) => s.events)
  const memories = useStore((s) => s.memories)
  const savedCrews = useStore((s) => s.savedCrews)
  const pastSeasons = useStore((s) => s.pastSeasons)
  const prev = useRef<Map<string, number> | null>(null)
  const prevMemories = useRef(memories.length)

  useEffect(() => {
    const levels = new Map(computeAchievements(profileTotals(allSpaces(useStore.getState()))).map((a) => [a.def.id, a.level]))
    // Only celebrate what you just did: one new memory, seconds old. Joining a crew
    // or switching crews changes totals too, and shouldn't fire a parade.
    const newest = memories[0]
    const justCompleted =
      memories.length === prevMemories.current + 1 && !!newest && Date.now() - new Date(newest.at).getTime() < 10_000
    prevMemories.current = memories.length
    if (prev.current && justCompleted) {
      const ups = [...levels].filter(([id, level]) => level > (prev.current!.get(id) ?? 0)).map(([id, level]) => ({ id, level }))
      if (ups.length) useUi.setState((u) => ({ levelUps: [...u.levelUps, ...ups] }))
    }
    prev.current = levels
  }, [events, memories, savedCrews, pastSeasons])
}
