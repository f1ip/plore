import type { ScenarioId } from "@/preview/scenarios"

/**
 * Drives the framed app the way a person would: tap a tab, press a button.
 * Shared by the showcase and the pitch site.
 */

export type Find = (doc: Document) => HTMLElement | null | undefined

export const byLabel = (label: string): Find => (doc) => doc.querySelector<HTMLElement>(`[aria-label="${label}"]`)
export const byText = (selector: string, match: (text: string) => boolean): Find => (doc) =>
  [...doc.querySelectorAll<HTMLElement>(selector)].find((el) => match(el.textContent?.trim() ?? ""))
export const navTab = (name: string) => byText("nav button", (t) => t === name)

export interface Stop {
  label: string
  scenario?: ScenarioId
  tab?: string
  then?: Find
}

export const STOPS: Stop[] = [
  { label: "Welcome & onboarding", scenario: "fresh" },
  { label: "Your week", tab: "Home" },
  { label: "Complete a challenge", tab: "Home", then: byText("button", (t) => /\+\d+ XP/.test(t) && /\d+\/\d+/.test(t)) },
  { label: "Build your week", then: byLabel("Build your week") },
  { label: "Crew leaderboard", tab: "Crew" },
  { label: "Memories", tab: "Memories" },
  { label: "Season recap", tab: "Profile", then: byText("button", (t) => t === "Play recap") },
  { label: "plore+", tab: "Profile", then: byText("button", (t) => t.startsWith("plore+")) },
]

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function waitFor(doc: () => Document | null | undefined, find: Find, timeout = 3000) {
  const end = Date.now() + timeout
  while (Date.now() < end) {
    const d = doc()
    const el = d && find(d)
    if (el) return el
    await sleep(60)
  }
  return null
}

export function createDriver(getFrame: () => HTMLIFrameElement | null, applyScenario: (id: ScenarioId) => Promise<void>) {
  const doc = () => getFrame()?.contentDocument

  return async function visit(stop: Stop) {
    if (stop.scenario) return applyScenario(stop.scenario)

    // Every other stop needs a crew; start one if the app is still on the welcome screen.
    const rendered: Find = (d) => d.querySelector<HTMLElement>("nav") ?? byText("button", (t) => t === "Create a Crew")(d)
    await waitFor(doc, rendered, 4000)
    if (!doc()?.querySelector("nav")) {
      await applyScenario("midSeason")
      await waitFor(doc, (d) => d.querySelector<HTMLElement>("nav"), 5000)
    }

    const d = doc()
    if (!d) return
    // Close whatever is open: recap, camera, dialogs, drawers.
    for (const label of ["Close recap", "Close"]) byLabel(label)(d)?.click()
    for (let i = 0; i < 2; i++) {
      d.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
      await sleep(120)
    }

    if (stop.tab) {
      ;(await waitFor(doc, navTab(stop.tab)))?.click()
      getFrame()?.contentWindow?.scrollTo({ top: 0 })
      await sleep(150)
    }
    if (stop.then) (await waitFor(doc, stop.then))?.click()
  }
}
