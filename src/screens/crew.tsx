import { useMemo, useState } from "react"
import { ChevronDownIcon, CrownIcon, TrophyIcon, UserPlusIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { SEASON, type Member } from "@/lib/data"
import { weekRangeLabel } from "@/lib/generate"
import { awards, standings, weeklyWinners, type Period, type Standing } from "@/lib/stats"
import { useStore } from "@/lib/store"
import { useCountUp } from "@/lib/use-count-up"
import { useUi } from "@/lib/ui"
import { MemberAvatar, Sparkle } from "@/components/brand"
import { CrewSwitcher } from "@/components/crews"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

export function Crew() {
  const crew = useStore((s) => s.crew)!
  const week = useStore((s) => s.week)!
  const members = useStore((s) => s.members)
  const events = useStore((s) => s.events)
  const pastSeasons = useStore((s) => s.pastSeasons)
  const setUi = useUi((s) => s.set)
  const [period, setPeriod] = useState<Period>("week")

  const since = period === "week" ? week.start : period === "season" ? crew.seasonStart : undefined
  const board = useMemo(() => standings(members, events, since), [members, events, since])
  const seasonAwards = useMemo(() => awards(members, events, crew.seasonStart), [members, events, crew.seasonStart])

  const totalWeeks = SEASON[crew.season].weeks
  const seasonPct = useCountUp(Math.min(100, (week.number / totalWeeks) * 100))
  const weeksLeft = Math.max(0, totalWeeks - week.number)

  const winners = useMemo(
    () => weeklyWinners(members, events, crew.seasonStart, week.number),
    [members, events, crew.seasonStart, week.number],
  )

  const byId = new Map(members.map((m) => [m.id, m]))

  return (
    <div className="px-5 pt-5 pb-28">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-mono text-[11px] tracking-widest text-muted-foreground uppercase">Your crew</p>
          <CrewSwitcher>
            <button className="mt-1 text-left" aria-label={`Switch crew, current: ${crew.name}`}>
              <h1 className="font-display text-4xl uppercase">
                {crew.name}
                <ChevronDownIcon className="ml-1.5 inline size-6 align-[-0.1em] text-muted-foreground" strokeWidth={2.5} />
              </h1>
            </button>
          </CrewSwitcher>
        </div>
        <Button variant="outline" className="rounded-full" onClick={() => setUi({ inviteOpen: true })}>
          <UserPlusIcon data-icon="inline-start" /> Invite
        </Button>
      </div>

      <div className="mt-5 rounded-3xl bg-ink p-4 text-paper shadow-card dark:bg-card">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold">{SEASON[crew.season].label} season</span>
          <span className="font-mono text-xs text-paper/70">
            {weeksLeft > 0 ? `${weeksLeft} wk${weeksLeft === 1 ? "" : "s"} left` : "Final week"}
          </span>
        </div>
        <Progress value={seasonPct} className="mt-3 h-1.5 bg-paper/15 [&>[data-slot=progress-indicator]]:bg-lime" />
        <p className="mt-2 text-xs text-paper/70">Top XP at the end of the season takes the crown. Every week has a winner too.</p>
      </div>

      <Tabs value={period} onValueChange={(v) => setPeriod(v as Period)} className="mt-6">
        <TabsList className="h-10 w-full rounded-full p-1">
          <TabsTrigger value="week" className="rounded-full">This week</TabsTrigger>
          <TabsTrigger value="season" className="rounded-full">Season</TabsTrigger>
          <TabsTrigger value="all" className="rounded-full">All time</TabsTrigger>
        </TabsList>
      </Tabs>

      <Podium rows={board.slice(0, 3)} />

      <ol className="mt-4 flex flex-col gap-2">
        {board.map((r) => (
          <li
            key={r.member.id}
            className={cn("flex items-center gap-3 rounded-2xl bg-card p-3 shadow-card", r.member.id === "me" && "ring-2 ring-coral")}
          >
            <span className="w-6 text-center font-mono text-sm font-semibold text-muted-foreground">{r.rank}</span>
            <MemberAvatar member={r.member} />
            <div className="flex-1">
              <p className="font-semibold">
                {r.member.id === "me" ? `${r.member.name} (you)` : r.member.name}
                {r.member.demo && <span className="ml-1.5 text-[10px] font-normal text-muted-foreground uppercase">demo</span>}
              </p>
              <p className="text-xs text-muted-foreground">{r.completed} challenge{r.completed === 1 ? "" : "s"}</p>
            </div>
            <span className="font-mono font-semibold">{r.xp.toLocaleString()}<span className="ml-1 text-xs text-muted-foreground">XP</span></span>
          </li>
        ))}
      </ol>

      {seasonAwards.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-2xl uppercase">Season awards<Sparkle className="mb-3 ml-1 size-3 text-coral" /></h2>
          <p className="text-sm text-muted-foreground">So far. Still anyone's game.</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {seasonAwards.map((a, i) => (
              <div key={a.title} className={cn("rounded-2xl p-4", ["bg-coral text-white", "bg-lavender text-ink", "bg-lime text-ink", "bg-ink text-paper dark:bg-card"][i % 4])}>
                <p className="font-heading text-lg leading-tight font-bold">{a.title}</p>
                <div className="mt-3 flex items-center gap-2">
                  <MemberAvatar member={a.member} className="size-7 text-xs ring-2 ring-white/40" />
                  <span className="text-sm font-semibold">{a.member.id === "me" ? "You" : a.member.name}</span>
                </div>
                <p className="mt-1 font-mono text-xs opacity-80">{a.value}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {winners.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-2xl uppercase">Weekly winners</h2>
          <ul className="no-scrollbar -mx-5 mt-4 flex gap-3 overflow-x-auto px-5 pb-2">
            {winners.map((w, i) => {
              const tone = ["bg-lime text-ink", "bg-coral text-white", "bg-lavender text-ink", "bg-ink text-paper dark:bg-card"][i % 4]
              const mine = w.winner.member.id === "me"
              return (
                <li key={w.number} className={cn("relative w-36 shrink-0 overflow-hidden rounded-2xl p-3.5 shadow-card", tone)}>
                  <TrophyIcon className="absolute -right-3 -bottom-3 size-20 opacity-15" strokeWidth={1.5} aria-hidden />
                  <p className="font-mono text-[10px] tracking-widest uppercase opacity-80">Week {w.number}</p>
                  <p className="mt-0.5 font-mono text-[9px] opacity-60">{weekRangeLabel(w.start)}</p>
                  <MemberAvatar member={w.winner.member} className="mt-4 size-10 text-base ring-2 ring-white/40" />
                  <p className="mt-2 truncate font-heading text-lg leading-tight font-bold">{mine ? "You" : w.winner.member.name}</p>
                  <p className="font-mono text-xs opacity-80">{w.winner.xp.toLocaleString()} XP</p>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {pastSeasons.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-2xl uppercase">Hall of fame</h2>
          <ul className="mt-4 flex flex-col gap-2">
            {pastSeasons.map((s) => {
              const winner = byId.get(s.winnerId)
              return (
                <li key={s.start} className="flex items-center gap-3 rounded-2xl bg-lime p-3 text-ink">
                  <CrownIcon className="size-5" />
                  <div className="flex-1 text-sm">
                    <p className="font-semibold">{winner ? (winner.id === "me" ? "You" : winner.name) : "Former member"}</p>
                    <p className="font-mono text-[10px] uppercase">
                      {weekRangeLabel(s.start).split(" – ")[0]} – {new Date(s.end).toLocaleDateString(undefined, { month: "short", day: "numeric" })} · {s.completed} done
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold">{s.winnerXp.toLocaleString()} XP</span>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}

function Podium({ rows }: { rows: Standing[] }) {
  if (!rows.length || rows[0].xp === 0) {
    return (
      <div className="mt-6 rounded-2xl border-2 border-dashed p-6 text-center text-sm text-muted-foreground">
        No XP yet. First one to finish a challenge takes the lead.
      </div>
    )
  }
  const order = [rows[1], rows[0], rows[2]]
  const heights = ["h-20", "h-28", "h-14"]
  const colors = ["bg-lavender", "bg-coral", "bg-lime"]
  return (
    <div className="mt-8">
      <div className="grid grid-cols-3 items-end gap-2">
        {order.map((r, i) =>
          r ? (
            <div key={r.member.id} className="flex flex-col items-center">
              {i === 1 && <CrownIcon className="mb-1 size-6 animate-crown text-coral" strokeWidth={2.4} />}
              <PodiumAvatar member={r.member} big={i === 1} />
              <p className="mt-2 max-w-full truncate text-sm font-semibold">{r.member.id === "me" ? "You" : r.member.name}</p>
              <p className="font-mono text-xs text-muted-foreground">
                {r.xp.toLocaleString()}
                <span className="ml-0.5 text-[10px]">XP</span>
              </p>
              <div
                className={cn(
                  "mt-2 flex w-full items-start justify-center rounded-t-2xl pt-3 font-display text-3xl text-ink shadow-[inset_0_-6px_0_rgba(0,0,0,0.12)]",
                  heights[i],
                  colors[i],
                )}
              >
                {r.rank}
              </div>
            </div>
          ) : (
            <div key={i} />
          ),
        )}
      </div>
      <div className="h-2 rounded-full bg-gradient-to-b from-muted to-border" aria-hidden />
    </div>
  )
}

function PodiumAvatar({ member, big }: { member: Member; big: boolean }) {
  return <MemberAvatar member={member} className={big ? "size-16 text-2xl" : "size-12 text-lg"} />
}
