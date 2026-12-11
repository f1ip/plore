import { CameraIcon, CheckIcon, FlameIcon, MinusIcon, PlusIcon, Trash2Icon, UsersIcon } from "lucide-react"

import { DIFFICULTY, MODES, formatAmount, formatProgress, type WeekChallenge } from "@/lib/data"
import { useStore } from "@/lib/store"
import { useUi } from "@/lib/ui"
import { ModeTile } from "@/components/brand"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"

export function ChallengeDrawer({ challengeId, onClose }: { challengeId: string | null; onClose: () => void }) {
  const challenge = useStore((s) => s.week?.challenges.find((c) => c.id === challengeId))
  return (
    <Drawer open={!!challengeId && !!challenge} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent className="mx-auto max-w-md">
        {challenge && <Body c={challenge} onClose={onClose} />}
      </DrawerContent>
    </Drawer>
  )
}

function Body({ c, onClose }: { c: WeekChallenge; onClose: () => void }) {
  const setProgress = useStore((s) => s.setProgress)
  const removeFromWeek = useStore((s) => s.removeFromWeek)
  const setUi = useUi((s) => s.set)
  const done = !!c.completedAt
  const reached = c.progress >= c.target
  const big = c.target > 12

  const finish = (withCamera: boolean) => {
    onClose()
    setUi({ capture: { challengeId: c.id, withCamera } })
  }

  return (
    <>
      <DrawerHeader className="items-start gap-3 group-data-[vaul-drawer-direction=bottom]/drawer-content:text-left">
        <div className="flex w-full items-start gap-3">
          <ModeTile mode={c.mode} className="size-12" />
          <div className="flex-1">
            <DrawerTitle className="font-heading text-xl leading-tight font-bold">{c.title}</DrawerTitle>
            <DrawerDescription className="mt-1">{c.detail ?? MODES[c.mode].blurb}</DrawerDescription>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge className="bg-coral font-mono text-white">+{c.xp} XP</Badge>
          <Badge variant="outline">{MODES[c.mode].label}</Badge>
          <Badge variant="outline">
            {Array.from({ length: c.difficulty }, (_, i) => <FlameIcon key={i} className="text-coral" />)}
            {DIFFICULTY[c.difficulty].label}
          </Badge>
          {c.together && <Badge variant="outline"><UsersIcon /> Crew challenge</Badge>}
          {c.photo && <Badge variant="outline"><CameraIcon /> Photo proof</Badge>}
          {c.sponsor && <Badge className="bg-lime text-ink">Sponsored · {c.sponsor} · bonus</Badge>}
        </div>
      </DrawerHeader>

      <div className="px-4">
        {done ? (
          <div className="flex items-center gap-3 rounded-2xl bg-muted p-4">
            <span className="grid size-8 place-items-center rounded-full bg-coral text-white">
              <CheckIcon className="size-4" strokeWidth={3} />
            </span>
            <div className="text-sm">
              <div className="font-semibold">Completed</div>
              <div className="text-muted-foreground">
                {new Date(c.completedAt!).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })} · saved to Memories
              </div>
            </div>
          </div>
        ) : c.target > 1 ? (
          <div className="rounded-2xl bg-muted p-4">
            <div className="mb-3 flex items-baseline justify-between">
              <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Progress</span>
              <span className="font-mono text-sm font-semibold">{formatProgress(c)}</span>
            </div>
            <Progress value={(c.progress / c.target) * 100} className="h-2 bg-background [&>[data-slot=progress-indicator]]:bg-coral" />
            {big ? (
              <div className="mt-4 flex gap-2">
                <Input
                  type="number"
                  inputMode="numeric"
                  aria-label={`Set ${c.unit}`}
                  className="h-10 flex-1 bg-background font-mono"
                  value={c.progress || ""}
                  placeholder="0"
                  onChange={(e) => setProgress(c.id, Number(e.target.value) || 0)}
                />
                {[0.1, 0.25].map((f) => {
                  const inc = Math.round(c.target * f)
                  return (
                    <Button key={f} variant="outline" className="h-10 font-mono" onClick={() => setProgress(c.id, c.progress + inc)}>
                      +{formatAmount(inc, c.unit)}
                    </Button>
                  )
                })}
              </div>
            ) : (
              <div className="mt-4 flex items-center justify-center gap-6">
                <Button variant="outline" size="icon-lg" className="size-11 rounded-full bg-background" aria-label="Decrease" onClick={() => setProgress(c.id, c.progress - 1)}>
                  <MinusIcon />
                </Button>
                <span className="w-16 text-center font-mono text-3xl font-semibold">{c.progress}</span>
                <Button size="icon-lg" className="size-11 rounded-full" aria-label="Increase" onClick={() => setProgress(c.id, c.progress + 1)}>
                  <PlusIcon />
                </Button>
              </div>
            )}
          </div>
        ) : null}
      </div>

      <DrawerFooter className="pb-safe">
        {!done && (
          <>
            {c.photo ? (
              <>
                <Button size="lg" className="h-12 rounded-full text-base font-semibold" disabled={!reached && c.target > 1} onClick={() => finish(true)}>
                  <CameraIcon data-icon="inline-start" /> Capture it · +{c.xp} XP
                </Button>
                <Button variant="ghost" className="rounded-full" disabled={!reached && c.target > 1} onClick={() => finish(false)}>
                  Complete without a photo
                </Button>
              </>
            ) : (
              <Button size="lg" className="h-12 rounded-full text-base font-semibold" disabled={!reached && c.target > 1} onClick={() => finish(false)}>
                <CheckIcon data-icon="inline-start" /> Complete · +{c.xp} XP
              </Button>
            )}
            {!reached && c.target > 1 && (
              <p className="text-center text-xs text-muted-foreground">Log your progress to unlock completion.</p>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground"
              onClick={() => {
                removeFromWeek(c.id)
                onClose()
              }}
            >
              <Trash2Icon data-icon="inline-start" /> Remove from this week
            </Button>
          </>
        )}
      </DrawerFooter>
    </>
  )
}
