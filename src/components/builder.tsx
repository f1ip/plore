import { useState } from "react"
import { CheckIcon, FlameIcon, PlusIcon, WandSparklesIcon } from "lucide-react"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import {
  DIFFICULTY,
  MODE_ORDER,
  MODES,
  WORKLOAD,
  type Difficulty,
  type Mode,
  type Workload,
} from "@/lib/data"
import { useCrewPool, useStore } from "@/lib/store"
import { useUi } from "@/lib/ui"
import { ModeTile } from "@/components/brand"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

const PILL =
  "h-9 flex-1 rounded-full border bg-card px-3 text-xs font-medium data-[state=on]:border-ink data-[state=on]:bg-ink data-[state=on]:text-paper dark:data-[state=on]:border-paper dark:data-[state=on]:bg-paper dark:data-[state=on]:text-ink"

export function Builder() {
  const open = useUi((s) => s.builderOpen)
  const setUi = useUi((s) => s.set)
  return (
    <Drawer open={open} onOpenChange={(o) => setUi({ builderOpen: o })}>
      <DrawerContent className="mx-auto h-[88dvh] max-w-md data-[vaul-drawer-direction=bottom]:max-h-[88dvh]">
        <DrawerHeader className="group-data-[vaul-drawer-direction=bottom]/drawer-content:text-left">
          <DrawerTitle className="font-display text-3xl uppercase">Build your week</DrawerTitle>
          <DrawerDescription>Curate a bucket list that's actually yours.</DrawerDescription>
        </DrawerHeader>
        <Tabs defaultValue="generate" className="min-h-0 flex-1 px-4">
          <TabsList className="h-10 w-full rounded-full p-1">
            <TabsTrigger value="generate" className="rounded-full">Generate</TabsTrigger>
            <TabsTrigger value="bank" className="rounded-full">Bank</TabsTrigger>
            <TabsTrigger value="custom" className="rounded-full">Write your own</TabsTrigger>
          </TabsList>
          <TabsContent value="generate" className="min-h-0 overflow-y-auto pb-6">
            <Generate onDone={() => setUi({ builderOpen: false })} />
          </TabsContent>
          <TabsContent value="bank" className="min-h-0">
            <Bank />
          </TabsContent>
          <TabsContent value="custom" className="min-h-0 overflow-y-auto pb-6">
            <Custom onDone={() => setUi({ builderOpen: false })} />
          </TabsContent>
        </Tabs>
      </DrawerContent>
    </Drawer>
  )
}

function Generate({ onDone }: { onDone: () => void }) {
  const crew = useStore((s) => s.crew)!
  const kept = useStore((s) => s.week!.challenges.filter((c) => c.completedAt).length)
  const regenerateWeek = useStore((s) => s.regenerateWeek)
  const [modes, setModes] = useState<Mode[]>(crew.modes)
  const [craziness, setCraziness] = useState<Difficulty>(crew.craziness)
  const [workload, setWorkload] = useState<Workload>(crew.workload)
  const [count, setCount] = useState(crew.challengeCount)

  return (
    <div className="flex flex-col gap-6 pt-4">
      <section>
        <Label className="mb-2 block">Modes</Label>
        <ToggleGroup type="multiple" value={modes} onValueChange={(v) => setModes(v as Mode[])} className="w-full flex-wrap">
          {MODE_ORDER.map((m) => (
            <ToggleGroupItem key={m} value={m} className={PILL}>
              {MODES[m].label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </section>
      <section>
        <div className="mb-3 flex justify-between">
          <Label>Craziness</Label>
          <span className="font-mono text-xs text-coral uppercase">{DIFFICULTY[craziness].label}</span>
        </div>
        <Slider min={1} max={3} step={1} value={[craziness]} onValueChange={([v]) => setCraziness(v as Difficulty)} />
        <p className="mt-2 text-xs text-muted-foreground">{DIFFICULTY[craziness].note}</p>
      </section>
      <section>
        <Label className="mb-2 block">Workload this week</Label>
        <ToggleGroup type="single" value={workload} onValueChange={(v) => v && setWorkload(v as Workload)} className="w-full">
          {(Object.keys(WORKLOAD) as Workload[]).map((w) => (
            <ToggleGroupItem key={w} value={w} className={PILL}>
              {WORKLOAD[w].label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <p className="mt-2 text-xs text-muted-foreground">{WORKLOAD[workload].note}</p>
      </section>
      <section>
        <div className="mb-3 flex justify-between">
          <Label>Challenges per week</Label>
          <span className="font-mono text-sm font-semibold">{count}</span>
        </div>
        <Slider min={3} max={10} step={1} value={[count]} onValueChange={([v]) => setCount(v)} />
      </section>
      <Button
        size="lg"
        className="h-12 rounded-full text-base font-semibold"
        disabled={!modes.length}
        onClick={() => {
          regenerateWeek({ modes, craziness, workload, challengeCount: count })
          toast.success("Fresh week dropped", { description: kept ? `Kept your ${kept} completed challenge${kept > 1 ? "s" : ""}.` : undefined })
          onDone()
        }}
      >
        <WandSparklesIcon data-icon="inline-start" /> Regenerate this week
      </Button>
      <p className="-mt-3 text-center text-xs text-muted-foreground">Completed challenges stay. Everything else gets rerolled.</p>
    </div>
  )
}

function Bank() {
  const pool = useCrewPool()
  const challenges = useStore((s) => s.week!.challenges)
  const inWeek = new Set(challenges.map((c) => c.id))
  const addToWeek = useStore((s) => s.addToWeek)
  const [mode, setMode] = useState<Mode>("social")
  const items = pool.filter((c) => c.mode === mode)

  return (
    <div className="flex h-full flex-col pt-4">
      <ToggleGroup type="single" value={mode} onValueChange={(v) => v && setMode(v as Mode)} className="w-full">
        {MODE_ORDER.map((m) => (
          <ToggleGroupItem key={m} value={m} className={PILL}>
            {MODES[m].label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <ScrollArea className="mt-3 min-h-0 flex-1">
        <ul className="flex flex-col gap-2 pb-6">
          {items.map((c) => {
            const added = inWeek.has(c.id)
            return (
              <li key={c.id} className="flex items-center gap-3 rounded-2xl bg-muted/60 p-3">
                <ModeTile mode={c.mode} className="size-9" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-snug font-semibold">{c.title}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                    <span className="font-mono">+{c.xp} XP</span>
                    <span className="inline-flex">
                      {Array.from({ length: c.difficulty }, (_, i) => <FlameIcon key={i} className="size-3 text-coral" />)}
                    </span>
                    {c.custom && <Badge variant="outline" className="h-4 px-1.5 text-[9px]">Custom</Badge>}
                    {c.sponsor && <Badge className="h-4 bg-lime px-1.5 text-[9px] text-ink">Sponsored · {c.sponsor}</Badge>}
                  </p>
                </div>
                <Button
                  size="icon"
                  variant={added ? "secondary" : "default"}
                  className="rounded-full"
                  disabled={added}
                  aria-label={added ? "Already in this week" : `Add ${c.title}`}
                  onClick={() => {
                    addToWeek(c)
                    toast.success("Added to this week")
                  }}
                >
                  {added ? <CheckIcon /> : <PlusIcon />}
                </Button>
              </li>
            )
          })}
        </ul>
      </ScrollArea>
    </div>
  )
}

const XP_BY_DIFF: Record<Difficulty, number> = { 1: 120, 2: 200, 3: 300 }

function Custom({ onDone }: { onDone: () => void }) {
  const addCustom = useStore((s) => s.addCustom)
  const [title, setTitle] = useState("")
  const [mode, setMode] = useState<Mode>("wildcard")
  const [difficulty, setDifficulty] = useState<Difficulty>(2)
  const [target, setTarget] = useState(1)
  const [unit, setUnit] = useState("")
  const [together, setTogether] = useState(false)
  const [photo, setPhoto] = useState(true)
  const [outside, setOutside] = useState(false)

  return (
    <form
      className="flex flex-col gap-5 pt-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (!title.trim()) return
        addCustom({
          title: title.trim(),
          mode,
          difficulty,
          xp: XP_BY_DIFF[difficulty],
          target: Math.max(1, target),
          unit: unit.trim(),
          together,
          photo,
          outsideMinutes: outside ? 60 : undefined,
          newPlace: outside || undefined,
        })
        toast.success("Added to this week and saved to your bank")
        onDone()
      }}
    >
      <div className="grid gap-2">
        <Label htmlFor="ctitle">Challenge</Label>
        <Input id="ctitle" className="h-11" placeholder="Get pancakes at 3am" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={70} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-2">
          <Label>Mode</Label>
          <Select value={mode} onValueChange={(v) => setMode(v as Mode)}>
            <SelectTrigger className="h-10 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MODE_ORDER.map((m) => (
                <SelectItem key={m} value={m}>
                  {MODES[m].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-2">
          <Label>Difficulty</Label>
          <Select value={`${difficulty}`} onValueChange={(v) => setDifficulty(Number(v) as Difficulty)}>
            <SelectTrigger className="h-10 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {([1, 2, 3] as Difficulty[]).map((d) => (
                <SelectItem key={d} value={`${d}`}>
                  {DIFFICULTY[d].label} · {XP_BY_DIFF[d]} XP
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-2">
          <Label htmlFor="ctarget">Goal</Label>
          <Input id="ctarget" type="number" inputMode="numeric" min={1} className="h-10 font-mono" value={target} onChange={(e) => setTarget(Number(e.target.value))} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="cunit">Unit <span className="font-normal text-muted-foreground">(optional)</span></Label>
          <Input id="cunit" className="h-10" placeholder="hrs, miles…" value={unit} onChange={(e) => setUnit(e.target.value)} maxLength={10} />
        </div>
      </div>
      <div className="divide-y rounded-2xl bg-muted/60">
        <Toggle label="Crew challenge" note="Everyone tagged earns XP" checked={together} onChange={setTogether} />
        <Toggle label="Photo proof" note="Opens the camera to finish" checked={photo} onChange={setPhoto} />
        <Toggle label="Gets you outside" note="Counts toward hours outside" checked={outside} onChange={setOutside} />
      </div>
      <Button type="submit" size="lg" className={cn("h-12 rounded-full text-base font-semibold")} disabled={!title.trim()}>
        <PlusIcon data-icon="inline-start" /> Add to this week
      </Button>
    </form>
  )
}

function Toggle({ label, note, checked, onChange }: { label: string; note: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-3 p-3">
      <span className="flex-1">
        <span className="block text-sm font-medium">{label}</span>
        <span className="text-xs text-muted-foreground">{note}</span>
      </span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  )
}
