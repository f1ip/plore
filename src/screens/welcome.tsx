import { useState } from "react"
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import {
  DIFFICULTY,
  MODE_ORDER,
  MODES,
  SEASON,
  WORKLOAD,
  type Difficulty,
  type Mode,
  type SeasonLength,
  type Workload,
} from "@/lib/data"
import { useStore } from "@/lib/store"
import { Logo, ModeTile, Sparkle, Scribble } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

type Flow = "start" | "create" | "join"

export function Welcome() {
  const [flow, setFlow] = useState<Flow>("start")
  // Someone who left all their crews keeps their name.
  const knownName = useStore((s) => s.me?.name)
  if (flow === "create") return <CreateCrew knownName={knownName} onBack={() => setFlow("start")} />
  if (flow === "join") return <JoinCrew knownName={knownName} onBack={() => setFlow("start")} />

  return (
    <div className="dark relative flex min-h-dvh flex-col overflow-hidden bg-ink text-paper">
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 55% at 50% 38%, #ffb36b 0%, #ff684a 22%, #8c3a4f 45%, #2a1a2e 68%, #171719 85%)",
        }}
      />
      <div aria-hidden className="absolute top-[30%] left-1/2 size-24 -translate-x-1/2 rounded-full bg-[#ffe1a8] blur-md" />
      <Skyline />

      <div className="relative z-10 flex flex-1 flex-col px-7 pt-[18dvh]">
        <p className="ml-auto max-w-[9rem] rotate-[-8deg] text-right font-hand text-lg leading-tight text-paper/90">
          same people. more stories.
          <Scribble className="ml-auto text-paper/80" />
        </p>
      </div>

      <div className="relative z-10 px-7 pb-safe">
        <Logo className="text-7xl text-paper" />
        <p className="mt-3 font-mono text-xs tracking-[0.35em] text-paper/80 uppercase">
          Life is better
          <br />
          when you play.
        </p>
        <div className="mt-10 mb-4 flex flex-col gap-3">
          <Button
            size="lg"
            className="h-12 rounded-full bg-paper text-base font-semibold text-ink hover:bg-paper/90"
            onClick={() => setFlow("create")}
          >
            Create a Crew
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="h-12 rounded-full border-paper/70 bg-transparent text-base font-semibold text-paper hover:bg-paper/10 dark:bg-transparent"
            onClick={() => setFlow("join")}
          >
            Join with Code
          </Button>
        </div>
      </div>
    </div>
  )
}

function Skyline() {
  return (
    <svg aria-hidden viewBox="0 0 400 260" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[58%] w-full fill-ink">
      <path d="M0 140 L18 132 L30 138 L44 120 L58 128 L70 110 L84 126 L100 118 L112 130 L130 124 L150 135 L170 128 L190 134 L210 126 L232 132 L252 120 L272 130 L290 112 L306 126 L322 118 L340 130 L360 122 L380 132 L400 126 L400 260 L0 260Z" opacity=".55" />
      {/* friends on a hill, arms up */}
      <path d="M0 200 Q120 150 200 168 T400 190 L400 260 L0 260Z" />
      <circle cx="120" cy="128" r="9" />
      <path d="M108 168 Q112 140 120 138 Q128 140 132 168Z" />
      <path d="M126 140 L140 98 L144 100 L132 144Z" />
      <circle cx="165" cy="132" r="8" />
      <path d="M154 170 Q157 146 165 142 Q173 146 176 170Z" />
      <circle cx="205" cy="126" r="9" />
      <path d="M193 168 Q196 140 205 136 Q214 140 217 168Z" />
      <path d="M212 140 L226 104 L230 106 L218 144Z" />
      <path d="M198 140 L184 106 L180 108 L192 144Z" />
      <circle cx="250" cy="134" r="8" />
      <path d="M239 172 Q242 148 250 144 Q258 148 261 172Z" />
      <circle cx="290" cy="138" r="8" />
      <path d="M279 176 Q282 152 290 148 Q298 152 301 176Z" />
      <path d="M296 152 L306 120 L310 122 L300 156Z" />
    </svg>
  )
}

function Shell({
  step,
  total,
  title,
  onBack,
  children,
  footer,
}: {
  step: number
  total: number
  title: React.ReactNode
  onBack: () => void
  children: React.ReactNode
  footer: React.ReactNode
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="flex items-center gap-3 px-5 pt-5">
        <Button variant="ghost" size="icon" className="rounded-full" onClick={onBack} aria-label="Back">
          <ArrowLeftIcon />
        </Button>
        <div className="flex flex-1 gap-1.5">
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={cn("h-1 flex-1 rounded-full bg-muted", i <= step && "bg-coral")} />
          ))}
        </div>
        <Logo className="text-lg" />
      </header>
      <main className="flex-1 px-6 pt-8 pb-6">
        <h1 className="font-display mb-6 text-4xl uppercase">{title}</h1>
        {children}
      </main>
      <footer className="sticky bottom-0 bg-background/90 px-6 pt-4 pb-safe backdrop-blur">{footer}</footer>
    </div>
  )
}

const CRAZY_LABELS = [DIFFICULTY[1].label, DIFFICULTY[2].label, DIFFICULTY[3].label]

interface FlowProps {
  onBack: () => void
  onDone?: () => void
  /** Already set up a profile? Then don't ask for a name again. */
  knownName?: string
}

export function CreateCrew({ onBack, onDone, knownName }: FlowProps) {
  const createCrew = useStore((s) => s.createCrew)
  const [step, setStep] = useState(0)
  const [myName, setMyName] = useState(knownName ?? "")
  const [crewName, setCrewName] = useState("")
  const [modes, setModes] = useState<Mode[]>(["social", "academic", "health", "wildcard"])
  const [craziness, setCraziness] = useState<Difficulty>(2)
  const [workload, setWorkload] = useState<Workload>("normal")
  const [season, setSeason] = useState<SeasonLength>("quarter")
  const [demoFriends, setDemoFriends] = useState(true)

  const canNext = [myName.trim() && crewName.trim(), modes.length > 0, true][step]
  const next = () => {
    if (step < 2) setStep(step + 1)
    else {
      createCrew({ myName, crewName, modes, craziness, workload, season, demoFriends })
      onDone?.()
    }
  }

  const footer = (
    <Button
      size="lg"
      className="h-12 w-full rounded-full text-base font-semibold"
      disabled={!canNext}
      onClick={next}
    >
      {step < 2 ? "Next" : "Drop our first week"}
      {step < 2 ? <ArrowRightIcon data-icon="inline-end" /> : <Sparkle data-icon="inline-end" />}
    </Button>
  )

  if (step === 0)
    return (
      <Shell step={0} total={3} onBack={onBack} footer={footer} title={knownName ? <>Start a<br />new crew</> : <>Start your<br />crew</>}>
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            if (canNext) next()
          }}
        >
          {!knownName && (
            <div className="grid gap-2">
              <Label htmlFor="me">What do your friends call you?</Label>
              <Input id="me" className="h-12 rounded-xl text-base" placeholder="Alex" value={myName} onChange={(e) => setMyName(e.target.value)} autoFocus />
            </div>
          )}
          <div className="grid gap-2">
            <Label htmlFor="crew">Crew name</Label>
            <Input id="crew" className="h-12 rounded-xl text-base" placeholder="Sunset Club" value={crewName} onChange={(e) => setCrewName(e.target.value)} autoFocus={!!knownName} />
          </div>
          <button type="submit" hidden />
        </form>
        <p className="mt-10 rotate-[-3deg] font-hand text-xl text-muted-foreground">do it for the story.</p>
      </Shell>
    )

  if (step === 1)
    return (
      <Shell step={1} total={3} onBack={() => setStep(0)} footer={footer} title={<>Pick your<br />modes</>}>
        <p className="-mt-3 mb-5 text-sm text-muted-foreground">Your weekly bucket list pulls from these. Change them anytime.</p>
        <div className="grid gap-3">
          {MODE_ORDER.map((m) => {
            const on = modes.includes(m)
            return (
              <button
                key={m}
                type="button"
                aria-pressed={on}
                onClick={() => setModes(on ? modes.filter((x) => x !== m) : [...modes, m])}
                className={cn(
                  "flex items-center gap-4 rounded-2xl border-2 bg-card p-4 text-left transition-colors",
                  on ? "border-ink dark:border-paper" : "border-transparent opacity-70",
                )}
              >
                <ModeTile mode={m} />
                <span className="flex-1">
                  <span className="block font-heading text-lg font-bold">{MODES[m].label}</span>
                  <span className="text-sm text-muted-foreground">{MODES[m].blurb}</span>
                </span>
                <span className={cn("grid size-6 place-items-center rounded-full border-2", on ? "border-coral bg-coral text-white" : "border-border")}>
                  {on && <CheckIcon className="size-3.5" strokeWidth={3} />}
                </span>
              </button>
            )
          })}
        </div>
      </Shell>
    )

  return (
    <Shell step={2} total={3} onBack={() => setStep(1)} footer={footer} title={<>Set the<br />vibe</>}>
      <div className="flex flex-col gap-7">
        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <Label>How crazy are we getting?</Label>
            <span className="font-mono text-xs text-coral uppercase">{DIFFICULTY[craziness].label}</span>
          </div>
          <Slider min={1} max={3} step={1} value={[craziness]} onValueChange={([v]) => setCraziness(v as Difficulty)} />
          <div className="mt-2 flex justify-between font-mono text-[10px] text-muted-foreground uppercase">
            {CRAZY_LABELS.map((l) => <span key={l}>{l}</span>)}
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{DIFFICULTY[craziness].note}</p>
        </section>

        <section>
          <Label className="mb-3 block">What's this week looking like?</Label>
          <ToggleGroup
            type="single"
            variant="outline"
            value={workload}
            onValueChange={(v) => v && setWorkload(v as Workload)}
            className="w-full"
          >
            {(Object.keys(WORKLOAD) as Workload[]).map((w) => (
              <ToggleGroupItem key={w} value={w} className="h-10 flex-1 data-[state=on]:bg-ink data-[state=on]:text-paper dark:data-[state=on]:bg-paper dark:data-[state=on]:text-ink">
                {WORKLOAD[w].label.replace(" week", "")}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <p className="mt-2 text-sm text-muted-foreground">{WORKLOAD[workload].note}</p>
        </section>

        <section>
          <Label className="mb-3 block">Crown a winner every…</Label>
          <ToggleGroup type="single" variant="outline" value={season} onValueChange={(v) => v && setSeason(v as SeasonLength)} className="w-full">
            {(Object.keys(SEASON) as SeasonLength[]).map((s) => (
              <ToggleGroupItem key={s} value={s} className="h-10 flex-1 data-[state=on]:bg-ink data-[state=on]:text-paper dark:data-[state=on]:bg-paper dark:data-[state=on]:text-ink">
                {SEASON[s].label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <p className="mt-2 text-sm text-muted-foreground">Plus a weekly winner, every week.</p>
        </section>

        <label className="flex items-center gap-4 rounded-2xl bg-card p-4">
          <span className="flex-1">
            <span className="block font-medium">Add demo friends</span>
            <span className="text-sm text-muted-foreground">See how it plays before your crew joins.</span>
          </span>
          <Switch checked={demoFriends} onCheckedChange={setDemoFriends} />
        </label>
      </div>
    </Shell>
  )
}

export function JoinCrew({ onBack, onDone, knownName }: FlowProps) {
  const joinCrew = useStore((s) => s.joinCrew)
  const [myName, setMyName] = useState(knownName ?? "")
  const [code, setCode] = useState("")
  const ok = myName.trim() && code.length === 6
  const join = () => {
    joinCrew(myName, code)
    onDone?.()
  }

  return (
    <Shell
      step={0}
      total={1}
      onBack={onBack}
      title={knownName ? <>Join another<br />crew</> : <>Join your<br />crew</>}
      footer={
        <Button size="lg" className="h-12 w-full rounded-full text-base font-semibold" disabled={!ok} onClick={join}>
          Join crew
          <ArrowRightIcon data-icon="inline-end" />
        </Button>
      }
    >
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          if (ok) join()
        }}
      >
        {!knownName && (
          <div className="grid gap-2">
            <Label htmlFor="jname">Your name</Label>
            <Input id="jname" className="h-12 rounded-xl text-base" placeholder="Alex" value={myName} onChange={(e) => setMyName(e.target.value)} autoFocus />
          </div>
        )}
        <div className="grid gap-2">
          <Label htmlFor="code">Invite code</Label>
          <Input
            id="code"
            className="h-14 rounded-xl text-center font-mono text-2xl tracking-[0.5em] uppercase"
            placeholder="XXXXXX"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
            autoFocus={!!knownName}
          />
          <p className="text-sm text-muted-foreground">Preview build: any 6-character code drops you into a sample crew that's mid-season.</p>
        </div>
        <button type="submit" hidden />
      </form>
    </Shell>
  )
}
