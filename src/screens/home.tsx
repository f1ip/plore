import { useMemo, useState } from "react"
import { BellIcon, CheckIcon, ChevronDownIcon, ChevronRightIcon, PlusIcon, SettingsIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { MODE_ORDER, MODES, formatProgress, type Mode, type WeekChallenge } from "@/lib/data"
import { weekRangeLabel } from "@/lib/generate"
import { standings } from "@/lib/stats"
import { useStore } from "@/lib/store"
import { useCountUp, useCountUpInt } from "@/lib/use-count-up"
import { useUi } from "@/lib/ui"
import { Logo, MemberAvatar, ModeTile, Sparkle } from "@/components/brand"
import { ChallengeDrawer } from "@/components/challenge-drawer"
import { CrewSwitcher } from "@/components/crews"
import { FeedSheet } from "@/components/feed-sheet"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

type Filter = "all" | Mode

export function Home() {
  const crew = useStore((s) => s.crew)!
  const week = useStore((s) => s.week)!
  const members = useStore((s) => s.members)
  const events = useStore((s) => s.events)
  const feedSeenAt = useStore((s) => s.feedSeenAt)
  const setUi = useUi((s) => s.set)
  const [filter, setFilter] = useState<Filter>("all")
  const [openId, setOpenId] = useState<string | null>(null)
  const [feedOpen, setFeedOpen] = useState(false)

  const board = useMemo(() => standings(members, events, week.start), [members, events, week.start])
  const mine = board.find((r) => r.member.id === "me")
  const leader = board[0]
  const gap = leader && mine ? leader.xp - mine.xp : 0
  const myXp = useCountUpInt(mine?.xp ?? 0)
  const unread = events.some((e) => e.memberId !== "me" && (!feedSeenAt || e.at > feedSeenAt))

  const visible = week.challenges.filter((c) => filter === "all" || c.mode === filter)
  const open = visible.filter((c) => !c.completedAt)
  const done = visible.filter((c) => c.completedAt)
  const doneCount = week.challenges.filter((c) => c.completedAt).length
  const donePct = useCountUp(week.challenges.length ? (doneCount / week.challenges.length) * 100 : 0)
  const present = new Set(week.challenges.map((c) => c.mode))

  return (
    <div className="pb-28">
      <header className="sticky top-0 z-20 flex items-center justify-between bg-background/85 px-5 pt-4 pb-3 backdrop-blur">
        <div className="flex min-w-0 items-center gap-2.5">
          <Logo className="text-[1.7rem]" />
          <CrewSwitcher>
            <button className="flex min-w-0 items-center gap-1 rounded-full bg-muted py-1 pr-2 pl-3 text-xs font-semibold" aria-label={`Switch crew, current: ${crew.name}`}>
              <span className="max-w-32 truncate">{crew.name}</span>
              <ChevronDownIcon className="size-3.5 shrink-0" />
            </button>
          </CrewSwitcher>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button variant="ghost" size="icon-lg" className="relative rounded-full" aria-label="Activity" onClick={() => setFeedOpen(true)}>
            <BellIcon className="size-5" />
            {unread && <span className="absolute top-2 right-2 size-2 rounded-full bg-coral ring-2 ring-background" />}
          </Button>
          <Button variant="ghost" size="icon-lg" className="rounded-full" aria-label="Settings" onClick={() => setUi({ settingsOpen: true })}>
            <SettingsIcon className="size-5" />
          </Button>
        </div>
      </header>

      <div className="no-scrollbar flex gap-4 overflow-x-auto px-5 pt-1 pb-4">
        <button className="flex w-14 shrink-0 flex-col items-center gap-1.5" onClick={() => setUi({ inviteOpen: true })}>
          <span className="grid size-14 place-items-center rounded-full border-2 border-dashed border-foreground/30">
            <PlusIcon className="size-5" />
          </span>
          <span className="text-[11px] text-muted-foreground">Your Crew</span>
        </button>
        {board.map((r) => (
          <div key={r.member.id} className="flex w-14 shrink-0 flex-col items-center gap-1.5">
            <div className="relative">
              <MemberAvatar member={r.member} className="size-14 text-xl" />
              {r.rank === 1 && r.xp > 0 && (
                <Sparkle className="absolute -top-1 -right-1 size-4 text-coral" />
              )}
            </div>
            <span className="max-w-full truncate text-[11px] text-muted-foreground">
              {r.member.id === "me" ? "You" : r.member.name}
            </span>
          </div>
        ))}
      </div>

      <section className="px-5">
        <div className="flex items-start justify-between gap-3">
          <h1 className="font-display text-[2.1rem] uppercase">
            Your week
            <Sparkle className="mb-4 ml-1 size-4 text-coral" />
            <br />
            just dropped<span className="text-coral">.</span>
          </h1>
          <div className="pt-1 text-right font-mono text-[11px] leading-relaxed text-muted-foreground uppercase">
            <div className="text-sm font-semibold text-foreground">Week {week.number}</div>
            {weekRangeLabel(week.start)}
          </div>
        </div>

        <div className="mt-5 rounded-3xl bg-ink p-4 text-paper shadow-card dark:bg-card">
          <div className="grid grid-cols-3 divide-x divide-paper/15 text-center">
            <Stat label="Your XP" value={myXp.toLocaleString()} />
            <Stat label="Rank" value={mine ? `#${mine.rank}` : "–"} />
            <Stat label="Done" value={`${doneCount}/${week.challenges.length}`} />
          </div>
          <Progress
            value={donePct}
            className="mt-4 h-1.5 bg-paper/15 [&>[data-slot=progress-indicator]]:bg-lime"
          />
          <p className="mt-2.5 text-xs text-paper/70">
            {mine && mine.rank === 1 && mine.xp > 0
              ? "You're leading the crew this week. Keep it up."
              : gap > 0
                ? `${gap.toLocaleString()} XP behind ${leader.member.name} for the top spot.`
                : doneCount
                  ? "Tied for the lead. One more challenge settles it."
                  : "Finish a challenge to get on the board."}
          </p>
        </div>
      </section>

      <ToggleGroup
        type="single"
        value={filter}
        onValueChange={(v) => v && setFilter(v as Filter)}
        className="no-scrollbar mt-5 w-full justify-start gap-2 overflow-x-auto px-5"
        spacing={2}
      >
        {(["all", ...MODE_ORDER] as Filter[]).map((f) => (
          <ToggleGroupItem
            key={f}
            value={f}
            disabled={f !== "all" && !present.has(f)}
            className="h-8 shrink-0 rounded-full bg-muted px-4 text-xs font-medium data-[state=on]:bg-ink data-[state=on]:text-paper dark:data-[state=on]:bg-paper dark:data-[state=on]:text-ink"
          >
            {f === "all" ? "All" : MODES[f].label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <div className="mt-4 flex flex-col gap-3 px-5">
        {open.map((c) => (
          <ChallengeRow key={c.id} c={c} onOpen={() => setOpenId(c.id)} />
        ))}
        {!open.length && (
          <div className="rounded-2xl border-2 border-dashed p-6 text-center">
            <p className="font-heading text-lg font-bold">
              {week.challenges.length ? "All clear. Legendary." : "No challenges yet"}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">Add more from the bank, or write your own.</p>
            <Button className="mt-4 rounded-full" onClick={() => setUi({ builderOpen: true })}>
              <PlusIcon data-icon="inline-start" /> Add challenges
            </Button>
          </div>
        )}
        {done.length > 0 && (
          <>
            <h2 className="mt-4 font-mono text-[11px] tracking-widest text-muted-foreground uppercase">Completed</h2>
            {done.map((c) => (
              <ChallengeRow key={c.id} c={c} onOpen={() => setOpenId(c.id)} />
            ))}
          </>
        )}
      </div>

      <ChallengeDrawer challengeId={openId} onClose={() => setOpenId(null)} />
      <FeedSheet open={feedOpen} onOpenChange={setFeedOpen} />
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="font-mono text-xl font-semibold tabular-nums">{value}</div>
      <div className="mt-0.5 text-[10px] tracking-wider text-paper/60 uppercase">{label}</div>
    </div>
  )
}

function ChallengeRow({ c, onOpen }: { c: WeekChallenge; onOpen: () => void }) {
  const done = !!c.completedAt
  return (
    <button
      onClick={onOpen}
      className={cn(
        "flex w-full items-center gap-3 rounded-2xl bg-card p-3 text-left shadow-card transition-transform active:scale-[0.98]",
        done && "opacity-60",
      )}
    >
      <ModeTile mode={c.mode} />
      <span className="min-w-0 flex-1">
        <span className={cn("block text-sm leading-snug font-semibold", done && "line-through")}>{c.title}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="font-mono">+{c.xp} XP</span>
          {c.sponsor && <Badge variant="outline" className="h-4 px-1.5 text-[9px]">Sponsored</Badge>}
          {c.difficulty === 3 && <span className="text-coral">· unhinged</span>}
        </span>
      </span>
      <span className="font-mono text-xs text-muted-foreground">{done ? "" : formatProgress(c)}</span>
      {done ? (
        <span className="grid size-6 place-items-center rounded-full bg-coral text-white">
          <CheckIcon className="size-3.5" strokeWidth={3} />
        </span>
      ) : (
        <span className="grid size-6 place-items-center rounded-full border">
          <ChevronRightIcon className="size-3.5" />
        </span>
      )}
    </button>
  )
}
