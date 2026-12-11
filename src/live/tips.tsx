import { useState } from "react"
import { create } from "zustand"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CameraIcon,
  LightbulbIcon,
  ListChecksIcon,
  RotateCcwIcon,
  ScanEyeIcon,
  TimerIcon,
  XIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { Switch } from "@/components/ui/switch"
import { EVERYONE_BONUS, FLASH_BONUS, LEVEL, XP_BY_DIFFICULTY } from "@/live/quests"

const KEY = "plore-live-tips"

interface Saved {
  enabled: boolean
  seen: string[]
}

function read(): Saved {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { enabled: true, seen: [], ...JSON.parse(raw) }
  } catch {
    // Private mode or blocked storage: tips just reset on reload.
  }
  return { enabled: true, seen: [] }
}

function write(saved: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(saved))
  } catch {
    // Same as above.
  }
}

/** Contextual tips while playing: on by default, dismissed one at a time, or switched off entirely. Per phone. */
export const useTips = create<Saved & { dismiss: (id: string) => void; setEnabled: (on: boolean) => void }>()((set, get) => ({
  ...read(),
  dismiss: (id) => {
    const next = { enabled: get().enabled, seen: [...new Set([...get().seen, id])] }
    write(next)
    set(next)
  },
  setEnabled: (enabled) => {
    // Turning tips back on shows them all again.
    const next = { enabled, seen: enabled ? [] : get().seen }
    write(next)
    set(next)
  },
}))

/** A one-time tip that shows while `when` holds, until the player dismisses it or turns tips off. */
export function Tip({ id, when = true, children, className }: { id: string; when?: boolean; children: React.ReactNode; className?: string }) {
  const enabled = useTips((s) => s.enabled)
  const seen = useTips((s) => s.seen.includes(id))
  const dismiss = useTips((s) => s.dismiss)
  const setEnabled = useTips((s) => s.setEnabled)
  if (!enabled || seen || !when) return null
  return (
    <div role="note" className={cn("animate-badge-pop flex gap-3 rounded-2xl border-2 border-dashed border-coral/60 bg-coral/8 p-3 text-sm", className)}>
      <LightbulbIcon className="mt-0.5 size-5 shrink-0 text-coral" />
      <div className="min-w-0 flex-1">
        <div className="leading-snug">{children}</div>
        <div className="mt-2 flex gap-3 text-xs font-semibold">
          <button className="text-coral" onClick={() => dismiss(id)}>
            Got it
          </button>
          <button className="text-muted-foreground" onClick={() => setEnabled(false)}>
            Turn off tips
          </button>
        </div>
      </div>
      <button aria-label="Dismiss tip" className="self-start text-muted-foreground" onClick={() => dismiss(id)}>
        <XIcon className="size-4" />
      </button>
    </div>
  )
}

export function TipsSwitch({ className }: { className?: string }) {
  const enabled = useTips((s) => s.enabled)
  const setEnabled = useTips((s) => s.setEnabled)
  return (
    <label className={cn("flex items-center gap-4 rounded-2xl bg-card p-4 shadow-card", className)}>
      <span className="flex-1">
        <span className="block font-medium">Tips while I play</span>
        <span className="text-sm text-muted-foreground">Little hints at the right moment. Turn them off anytime.</span>
      </span>
      <Switch checked={enabled} onCheckedChange={setEnabled} />
    </label>
  )
}

const STEPS = [
  {
    icon: ListChecksIcon,
    title: "Pick your quests",
    body: `Tap any quest to see exactly what counts. ${LEVEL[1]} quests are ${XP_BY_DIFFICULTY[1]} XP, ${LEVEL[2]} ${XP_BY_DIFFICULTY[2]}, ${LEVEL[3]} ${XP_BY_DIFFICULTY[3]}. Close and easy, or far and big: your call.`,
  },
  {
    icon: CameraIcon,
    title: "Check what counts",
    body: "Every quest lists what has to be in the photo. Together quests need your crew in one shot; solo quests, any one crewmate can do. Use your camera's timer or pick from your camera roll.",
  },
  {
    icon: ScanEyeIcon,
    title: "Send it to the referee",
    body: "An AI referee checks each photo, usually within a minute. Don't wait around: start your next quest, and the XP lands when it's approved.",
  },
  {
    icon: RotateCcwIcon,
    title: "Rejected? Retake it",
    body: "The referee says what was missing. Fix it and send again. There's no penalty for trying.",
  },
  {
    icon: TimerIcon,
    title: "Beat the buzzer",
    body: `Flash quests can drop any time, and the first crew to post one gets +${FLASH_BONUS}. Get everyone in on a quest for a +${EVERYONE_BONUS} crew bonus, and be back in the room at 0:00.`,
  },
]

/** The optional walkthrough, opened from the ? button or the offer at the start of the round. */
export function Tour({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [step, setStep] = useState(0)
  const last = step === STEPS.length - 1
  const s = STEPS[step]
  const close = () => {
    onOpenChange(false)
    setStep(0)
  }
  return (
    <Drawer open={open} onOpenChange={(o) => (o ? onOpenChange(true) : close())}>
      <DrawerContent className="mx-auto max-w-md">
        <DrawerHeader className="items-start gap-3 group-data-[vaul-drawer-direction=bottom]/drawer-content:text-left">
          <div className="flex w-full gap-1.5">
            {STEPS.map((x, i) => (
              <span key={x.title} className={cn("h-1 flex-1 rounded-full bg-muted", i <= step && "bg-coral")} />
            ))}
          </div>
          <span className="mt-3 grid size-14 place-items-center rounded-2xl bg-coral/15 text-coral">
            <s.icon className="size-7" />
          </span>
          <DrawerTitle className="font-display text-3xl uppercase">{s.title}</DrawerTitle>
          <DrawerDescription className="text-base">{s.body}</DrawerDescription>
        </DrawerHeader>
        <div className="px-4">{last && <TipsSwitch />}</div>
        <DrawerFooter className="flex-row gap-2">
          {step > 0 && (
            <Button variant="outline" size="lg" className="h-12 rounded-full" onClick={() => setStep(step - 1)} aria-label="Back">
              <ArrowLeftIcon />
            </Button>
          )}
          <Button size="lg" className="h-12 flex-1 rounded-full text-base font-semibold" onClick={() => (last ? close() : setStep(step + 1))}>
            {last ? "Let's go" : "Next"}
            {!last && <ArrowRightIcon data-icon="inline-end" />}
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}
