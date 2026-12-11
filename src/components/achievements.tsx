import { useState } from "react"
import { AwardIcon, CheckIcon, ChevronRightIcon, CrownIcon, LockIcon, TrophyIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import type { Achievement } from "@/lib/achievements"
import type { Award } from "@/lib/stats"
import { Sparkle } from "@/components/brand"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { Progress } from "@/components/ui/progress"
import { useCountUp } from "@/lib/use-count-up"

/** Chunky Duolingo-style badge: colored tile, bottom "lip", level ribbon. */
export function AchievementBadge({ a, size = "md", shine }: { a: Achievement; size?: "sm" | "md" | "lg"; shine?: boolean }) {
  const locked = a.level === 0
  const Icon = a.def.icon
  const box = { sm: "size-16 rounded-2xl", md: "size-[4.5rem] rounded-[1.25rem]", lg: "size-28 rounded-[1.75rem]" }[size]
  const icon = { sm: "size-7", md: "size-8", lg: "size-12" }[size]
  return (
    <div className={cn("relative shrink-0", a.maxed && "drop-shadow-[0_0_10px_rgba(255,184,74,0.55)]")}>
      <div
        className={cn(
          "relative grid place-items-center overflow-hidden pb-3 shadow-[inset_0_-5px_0_rgba(0,0,0,0.18)]",
          box,
          locked ? "bg-muted text-muted-foreground/60" : a.def.badge,
          a.maxed && "ring-3 ring-[#ffb84a] ring-offset-2 ring-offset-background",
        )}
      >
        <span className="absolute -top-3 -left-3 size-10 rounded-full bg-white/20" aria-hidden />
        {shine && !locked && (
          <span className="absolute inset-y-0 left-0 w-1/3 animate-shine bg-gradient-to-r from-transparent via-white/70 to-transparent" aria-hidden />
        )}
        <Icon className={cn(icon, "drop-shadow-sm")} strokeWidth={2.4} />
        <span
          className={cn(
            "absolute inset-x-0 bottom-0 py-0.5 text-center font-heading text-[10px] font-bold tracking-wider uppercase",
            locked ? "bg-black/5" : "bg-black/20 text-white",
          )}
        >
          {locked ? (
            <span className="inline-flex items-center gap-0.5">
              <LockIcon className="size-2.5" /> Locked
            </span>
          ) : a.maxed ? (
            "Max"
          ) : (
            `Level ${a.level}`
          )}
        </span>
      </div>
    </div>
  )
}

/** "2 to go" once you're within reach: the last 3 units, or the last fifth. */
function toGo(a: Achievement) {
  if (a.maxed) return null
  const remaining = a.goal - a.value
  if (remaining <= 0) return null
  return remaining <= 3 || remaining / a.goal <= 0.2 ? remaining : null
}

function AchievementRow({ a, onOpen }: { a: Achievement; onOpen: () => void }) {
  const remaining = toGo(a)
  const pct = useCountUp(Math.min(100, (a.value / a.goal) * 100), 900)
  return (
    <button onClick={onOpen} className="flex w-full items-center gap-4 p-4 text-left transition-colors active:bg-muted/60">
      <AchievementBadge a={a} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-heading text-lg leading-tight font-bold">{a.def.title}</span>
          <span className="shrink-0 font-mono text-xs text-muted-foreground">
            {a.maxed ? "Complete" : `${Math.min(a.value, a.goal).toLocaleString()}/${a.goal.toLocaleString()}`}
          </span>
        </div>
        <Progress value={pct} className={cn("mt-2 h-3 bg-muted", a.def.fill)} />
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="text-sm leading-snug text-muted-foreground">{a.def.describe(a.goal)}</p>
          {remaining !== null && (
            <span className="shrink-0 rounded-full bg-coral px-2 py-0.5 text-[10px] font-bold text-white">{remaining.toLocaleString()} to go</span>
          )}
        </div>
      </div>
    </button>
  )
}

export function AchievementsSection({ achievements }: { achievements: Achievement[] }) {
  const [allOpen, setAllOpen] = useState(false)
  const [detail, setDetail] = useState<Achievement | null>(null)
  const unlocked = achievements.filter((a) => a.level > 0).length
  // Closest to leveling up first, so the list always shows something to chase.
  const featured = [...achievements]
    .filter((a) => !a.maxed)
    .sort((x, y) => y.value / y.goal - x.value / x.goal)
    .slice(0, 3)

  return (
    <section className="mt-12">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="font-display text-2xl uppercase">Achievements</h2>
          <p className="text-sm text-muted-foreground">
            {unlocked} of {achievements.length} unlocked
          </p>
        </div>
        <button className="flex items-center text-sm font-bold tracking-wide text-coral uppercase" onClick={() => setAllOpen(true)}>
          View all <ChevronRightIcon className="size-4" />
        </button>
      </div>
      <div className="mt-4 divide-y-2 overflow-hidden rounded-2xl border-2 bg-card">
        {featured.map((a) => (
          <AchievementRow key={a.def.id} a={a} onOpen={() => setDetail(a)} />
        ))}
      </div>

      <Drawer open={allOpen} onOpenChange={setAllOpen}>
        <DrawerContent className="mx-auto max-w-md data-[vaul-drawer-direction=bottom]:max-h-[88dvh]">
          <DrawerHeader className="group-data-[vaul-drawer-direction=bottom]/drawer-content:text-left">
            <DrawerTitle className="font-display text-3xl uppercase">Achievements</DrawerTitle>
            <DrawerDescription>
              {unlocked} of {achievements.length} unlocked. Tap a badge for details.
            </DrawerDescription>
          </DrawerHeader>
          <div className="grid grid-cols-3 gap-x-3 gap-y-6 overflow-y-auto px-4 pt-2 pb-10">
            {achievements.map((a) => (
              <button key={a.def.id} onClick={() => setDetail(a)} className="flex flex-col items-center gap-2 text-center">
                <AchievementBadge a={a} />
                <span className={cn("text-sm leading-tight font-semibold", a.level === 0 && "text-muted-foreground")}>{a.def.title}</span>
              </button>
            ))}
          </div>
        </DrawerContent>
      </Drawer>

      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        {detail && (
          <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-sm">
            <div className="flex flex-col items-center pt-2 text-center">
              <AchievementBadge a={detail} size="lg" />
              <DialogTitle className="mt-4 font-display text-3xl">{detail.def.title}</DialogTitle>
              <DialogDescription className="mt-1">
                {detail.maxed
                  ? "Every level complete. Legendary."
                  : detail.level === 0
                    ? `Locked · ${detail.def.describe(detail.goal)}`
                    : `Level ${detail.level} of ${detail.def.tiers.length} · Next: ${detail.def.describe(detail.goal).toLowerCase()}`}
              </DialogDescription>
            </div>
            {!detail.maxed && (
              <div>
                <Progress value={Math.min(100, (detail.value / detail.goal) * 100)} className={cn("h-3 bg-muted", detail.def.fill)} />
                <p className="mt-1.5 text-right font-mono text-xs text-muted-foreground">
                  {detail.value.toLocaleString()}/{detail.goal.toLocaleString()}
                </p>
              </div>
            )}
            <ol className="flex flex-col gap-1.5">
              {detail.def.tiers.map((goal, i) => {
                const done = detail.value >= goal
                return (
                  <li key={goal} className={cn("flex items-center gap-3 rounded-xl px-3 py-2 text-sm", done ? "bg-muted" : "text-muted-foreground")}>
                    <span
                      className={cn(
                        "grid size-6 place-items-center rounded-full text-[11px] font-bold",
                        done ? "bg-coral text-white" : "border-2",
                      )}
                    >
                      {done ? <CheckIcon className="size-3.5" strokeWidth={3} /> : i + 1}
                    </span>
                    <span className="flex-1">{detail.def.describe(goal)}</span>
                  </li>
                )
              })}
            </ol>
          </DialogContent>
        )}
      </Dialog>
    </section>
  )
}

function Trophy({
  icon: Icon,
  count,
  label,
  tone,
}: {
  icon: typeof TrophyIcon
  count: number
  label: string
  tone: string
}) {
  const earned = count > 0
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <div className="relative">
        <div
          className={cn(
            "grid size-[4.5rem] place-items-center rounded-full shadow-[inset_0_-5px_0_rgba(0,0,0,0.18)]",
            earned ? tone : "bg-muted text-muted-foreground/50",
          )}
        >
          <Icon className="size-9" strokeWidth={2.2} />
        </div>
        {earned && (
          <span className="absolute -top-1 -right-1 grid min-w-7 place-items-center rounded-full border-2 border-background bg-ink px-1.5 py-0.5 font-mono text-xs font-semibold text-paper dark:bg-paper dark:text-ink">
            ×{count}
          </span>
        )}
      </div>
      <span className={cn("text-xs leading-tight font-semibold", !earned && "text-muted-foreground")}>{label}</span>
    </div>
  )
}

export type CrewAward = Award & { crew: string }

export function TrophyCase({ weeklyWins, seasonWins, seasonAwards }: { weeklyWins: number; seasonWins: number; seasonAwards: CrewAward[] }) {
  return (
    <section className="mt-12">
      <h2 className="font-display text-2xl uppercase">
        Trophy case<Sparkle className="mb-3 ml-1 size-3 text-coral" />
      </h2>
      <div className="mt-4 rounded-2xl border-2 bg-card p-5">
        <div className="grid grid-cols-3 gap-2">
          <Trophy icon={TrophyIcon} count={weeklyWins} label="Weekly wins" tone="bg-[#ffb84a] text-ink" />
          <Trophy icon={CrownIcon} count={seasonWins} label="Season crowns" tone="bg-ink text-lime dark:bg-paper dark:text-ink" />
          <Trophy icon={AwardIcon} count={seasonAwards.length} label="Season awards" tone="bg-lavender text-ink" />
        </div>
        {/* The shelf. */}
        <div className="mt-3 h-2 rounded-full bg-gradient-to-b from-muted to-border" aria-hidden />
        {seasonAwards.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {seasonAwards.map((a) => (
              <span key={`${a.crew}-${a.title}`} className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">
                <Sparkle className="mr-1 mb-0.5 size-2.5 text-coral" />
                {a.title} · <span className="font-normal text-muted-foreground">{a.crew}</span>
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-center text-sm text-muted-foreground">Top a category this season to put an award on the shelf.</p>
        )}
      </div>
    </section>
  )
}
