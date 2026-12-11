import { useCallback, useRef, useState } from "react"
import { ArrowUpRightIcon, RotateCcwIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Logo } from "@/components/brand"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { STOPS, createDriver, type Stop } from "@/preview/driver"
import { PhoneFrame } from "@/preview/phone"
import { usePhoneScale } from "@/preview/phone-size"
import { SCENARIOS, loadScenario, type ScenarioId } from "@/preview/scenarios"

export function Showcase() {
  const scale = usePhoneScale(48, 48)
  const frameRef = useRef<HTMLIFrameElement>(null)
  const [frameKey, setFrameKey] = useState(0)
  const [loading, setLoading] = useState(false)
  const [scenario, setScenario] = useState<ScenarioId | "">("")
  const [active, setActive] = useState<string | null>(null)

  const applyScenario = useCallback(async (id: ScenarioId) => {
    setScenario(id)
    setLoading(true)
    await loadScenario(id)
    setFrameKey((k) => k + 1)
    setLoading(false)
  }, [])

  // Built per call: the driver is just closures, and reading the ref here keeps it out of render.
  const visit = (stop: Stop) => {
    setActive(stop.label)
    return createDriver(() => frameRef.current, applyScenario)(stop)
  }

  return (
    <div
      className="flex h-dvh overflow-hidden text-ink"
      style={{ background: "radial-gradient(55% 75% at 50% 50%, #ffffff 0%, #f6f3ec 55%, #ece8df 100%)" }}
    >
      <aside className="hidden flex-1 flex-col py-12 pl-[9vw] min-[1180px]:flex">
        <Logo className="text-[2.6rem]" />
        <div className="my-auto max-w-md">
          <p className="font-mono text-[11px] tracking-[0.28em] text-ink/55 uppercase">Weekly challenges for your crew</p>
          <h1 className="mt-6 font-heading text-[clamp(2.5rem,3.7vw,3.6rem)] leading-[0.98] font-semibold tracking-[-0.045em]">
            Life is better
            <br />
            when you play<span className="text-coral">.</span>
          </h1>
          <p className="mt-8 text-lg leading-relaxed text-ink/55">
            Same people. More stories.
            <br />
            A season worth remembering.
          </p>
          <div className="mt-12 h-px w-14 bg-ink/20" />
          <p className="mt-12 font-mono text-[11px] tracking-[0.28em] text-ink/80 uppercase">Interactive design study</p>
          <p className="mt-3 font-mono text-[11px] tracking-[0.2em] text-ink/45">10 / 2026</p>
        </div>
        <p className="text-sm text-ink/50">Designed for friends who'd rather be outside.</p>
      </aside>

      <main className="flex flex-1 shrink-0 items-center justify-center px-6 min-[900px]:flex-none min-[900px]:px-10">
        <PhoneFrame frameRef={frameRef} frameKey={frameKey} loading={loading} scale={scale} />
      </main>

      <aside className="no-scrollbar hidden flex-1 flex-col overflow-y-auto py-8 pr-[7vw] pl-4 min-[900px]:flex">
        <div className="my-auto w-full max-w-76">
          <p className="font-mono text-[11px] tracking-[0.28em] text-ink/55 uppercase">Explore the prototype</p>
          <h2 className="mt-5 font-heading text-[2.5rem] leading-none font-semibold tracking-[-0.045em]">
            Make life
            <br />
            a game<span className="text-coral">.</span>
          </h2>
          <p className="mt-5 leading-relaxed text-ink/55">
            Choose a starting point.
            <br />
            Everything stays on this device.
          </p>

          <label className="mt-8 block text-sm text-ink/60">Crew scenario</label>
          <Select value={scenario} onValueChange={(v) => applyScenario(v as ScenarioId)}>
            <SelectTrigger className="mt-2 h-9 w-full border-ink/10 bg-white/70 text-ink shadow-none">
              <SelectValue placeholder="Pick a starting point" />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(SCENARIOS) as ScenarioId[]).map((id) => (
                <SelectItem key={id} value={id}>
                  {SCENARIOS[id].label}
                  <span className="text-muted-foreground">· {SCENARIOS[id].note}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <ul className="mt-6">
            {STOPS.map((s) => (
              <li key={s.label} className="border-b border-ink/10">
                <button
                  onClick={() => visit(s)}
                  className={cn(
                    "group flex w-full items-center justify-between py-2.5 text-left text-[15px] transition-colors hover:text-coral",
                    active === s.label && "text-coral",
                  )}
                >
                  {s.label}
                  <ArrowUpRightIcon className="size-4 text-ink/40 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-coral" />
                </button>
              </li>
            ))}
          </ul>

          <button
            onClick={() => {
              setActive(null)
              applyScenario("fresh")
            }}
            className="mt-6 flex items-center gap-1.5 text-sm text-ink/55 hover:text-ink"
          >
            <RotateCcwIcon className="size-3.5" /> Reset demo data
          </button>

          <p className="mt-8 text-xs leading-relaxed text-ink/45">
            Simulated crew & payments · Live camera on localhost
            <br />
            Mobile-first · Clickable throughout ·{" "}
            <a href="/" className="underline underline-offset-2 hover:text-ink">
              Open full screen
            </a>
            {" · "}
            <a href="/pitch/" className="underline underline-offset-2 hover:text-ink">
              Pitch deck
            </a>
          </p>
        </div>
      </aside>
    </div>
  )
}
