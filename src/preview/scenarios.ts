import { del, set } from "idb-keyval"

import { MODE_ORDER } from "@/lib/data"
import { useStore } from "@/lib/store"

/**
 * Demo starting points for the showcase. Each one drives the app's own store
 * actions, then writes the result to the same IndexedDB key the framed app
 * hydrates from, so the app itself needs no preview-specific code.
 */
export const SCENARIOS = {
  fresh: { label: "First open", note: "Welcome & onboarding" },
  newCrew: { label: "A brand-new crew", note: "Week 1, demo friends" },
  midSeason: { label: "Mid-season", note: "Week 4 with history" },
  crushed: { label: "Crushed the week", note: "Every challenge done" },
  twoCrews: { label: "In two crews", note: "Switch between groups" },
  member: { label: "plore+ member", note: "Premium unlocked" },
} as const

export type ScenarioId = keyof typeof SCENARIOS

const THEME_KEY = "plore-theme"

async function save() {
  const { name, partialize, version } = useStore.persist.getOptions()
  const state = partialize ? partialize(useStore.getState()) : useStore.getState()
  await set(name!, JSON.stringify({ state, version }))
}

export async function loadScenario(id: ScenarioId) {
  // Hydration finishing after we act would overwrite the scenario with the old save.
  if (!useStore.persist.hasHydrated()) {
    await new Promise<void>((resolve) => {
      const unsub = useStore.persist.onFinishHydration(() => {
        unsub()
        resolve()
      })
    })
  }
  const store = useStore.getState()
  try {
    localStorage.removeItem(THEME_KEY)
  } catch {
    /* storage unavailable */
  }

  // Joining and creating keep existing crews, so every scenario starts clean.
  store.reset()
  if (id === "fresh") {
    await del(useStore.persist.getOptions().name!)
    return
  }

  if (id === "newCrew" || id === "twoCrews") {
    store.createCrew({
      myName: "Alex",
      crewName: "Sunset Club",
      modes: MODE_ORDER,
      craziness: 2,
      workload: "normal",
      season: "quarter",
      demoFriends: true,
    })
  }
  if (id !== "newCrew") useStore.getState().joinCrew("Alex", "SUNSET")

  if (id === "crushed") {
    const { week, setProgress, completeChallenge } = useStore.getState()
    for (const c of week?.challenges ?? []) {
      setProgress(c.id, c.target)
      completeChallenge(c.id, { memberIds: [] })
    }
  }

  if (id === "member") useStore.getState().setPro("semester")

  await save()
}

export async function resetDemo() {
  await loadScenario("fresh")
}
