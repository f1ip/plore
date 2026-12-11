import {
  BookOpenIcon,
  CameraIcon,
  CrownIcon,
  FlameIcon,
  MapIcon,
  MessageCircleHeartIcon,
  SproutIcon,
  TrophyIcon,
  UsersRoundIcon,
  ZapIcon,
  SkullIcon,
  HandshakeIcon,
  type LucideIcon,
} from "lucide-react"

import type { Memory, XpEvent } from "@/lib/data"
import { startOfWeek } from "@/lib/generate"
import { weeklyWinners } from "@/lib/stats"
import type { CrewSpace } from "@/lib/store"

export interface AchievementDef {
  id: string
  title: string
  icon: LucideIcon
  /** Goal for each level; reaching tiers[i] earns level i + 1. */
  tiers: number[]
  describe: (goal: number) => string
  /** Badge face and progress-bar fill. Kept as literal class strings so Tailwind sees them. */
  badge: string
  fill: string
}

export interface Achievement {
  def: AchievementDef
  value: number
  level: number
  goal: number
  maxed: boolean
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: "streak",
    title: "On Fire",
    icon: FlameIcon,
    tiers: [1, 3, 5, 10, 15, 25],
    describe: (g) => `Complete a challenge ${plural(g, "week")} in a row`,
    badge: "bg-coral text-white",
    fill: "[&>[data-slot=progress-indicator]]:bg-coral",
  },
  {
    id: "xp",
    title: "XP Hunter",
    icon: ZapIcon,
    tiers: [500, 1000, 2500, 5000, 10000, 25000],
    describe: (g) => `Earn ${g.toLocaleString()} XP`,
    badge: "bg-lime text-ink",
    fill: "[&>[data-slot=progress-indicator]]:bg-[#b8d43a]",
  },
  {
    id: "champion",
    title: "Champion",
    icon: TrophyIcon,
    tiers: [1, 3, 5, 10, 20],
    describe: (g) => `Win ${plural(g, "week")} in any crew`,
    badge: "bg-[#ffb84a] text-ink",
    fill: "[&>[data-slot=progress-indicator]]:bg-[#ffb84a]",
  },
  {
    id: "crown",
    title: "Crowned",
    icon: CrownIcon,
    tiers: [1, 2, 3, 5],
    describe: (g) => `Win ${plural(g, "season")}`,
    badge: "bg-ink text-lime dark:bg-paper dark:text-ink",
    fill: "[&>[data-slot=progress-indicator]]:bg-ink dark:[&>[data-slot=progress-indicator]]:bg-paper",
  },
  {
    id: "social",
    title: "Side Quester",
    icon: MessageCircleHeartIcon,
    tiers: [1, 5, 10, 25, 50],
    describe: (g) => `Finish ${plural(g, "social side quest")}`,
    badge: "bg-[#ff8fa3] text-white",
    fill: "[&>[data-slot=progress-indicator]]:bg-[#ff8fa3]",
  },
  {
    id: "academic",
    title: "Big Brain",
    icon: BookOpenIcon,
    tiers: [1, 5, 10, 25, 50],
    describe: (g) => `Finish ${plural(g, "academic challenge")}`,
    badge: "bg-lavender text-ink",
    fill: "[&>[data-slot=progress-indicator]]:bg-lavender",
  },
  {
    id: "outside",
    title: "Touch Grass",
    icon: SproutIcon,
    tiers: [1, 5, 10, 25, 50, 100],
    describe: (g) => `Spend ${plural(g, "hour")} outside on challenges`,
    badge: "bg-[#58cc6a] text-white",
    fill: "[&>[data-slot=progress-indicator]]:bg-[#58cc6a]",
  },
  {
    id: "explorer",
    title: "Explorer",
    icon: MapIcon,
    tiers: [1, 3, 10, 25, 50],
    describe: (g) => `Discover ${plural(g, "new place")}`,
    badge: "bg-[#4ab8ff] text-white",
    fill: "[&>[data-slot=progress-indicator]]:bg-[#4ab8ff]",
  },
  {
    id: "unhinged",
    title: "Unhinged",
    icon: SkullIcon,
    tiers: [1, 3, 10, 25],
    describe: (g) => `Clear ${plural(g, "unhinged challenge")}`,
    badge: "bg-[#a05cff] text-white",
    fill: "[&>[data-slot=progress-indicator]]:bg-[#a05cff]",
  },
  {
    id: "photos",
    title: "Paparazzi",
    icon: CameraIcon,
    tiers: [1, 5, 15, 30, 60],
    describe: (g) => `Save ${plural(g, "photo memory", "photo memories")}`,
    badge: "bg-[#ff684a] text-lime",
    fill: "[&>[data-slot=progress-indicator]]:bg-coral",
  },
  {
    id: "squad",
    title: "Squad Goals",
    icon: HandshakeIcon,
    tiers: [1, 5, 15, 30],
    describe: (g) => `Complete ${plural(g, "challenge")} with crewmates tagged`,
    badge: "bg-[#7dd3c0] text-ink",
    fill: "[&>[data-slot=progress-indicator]]:bg-[#7dd3c0]",
  },
  {
    id: "crews",
    title: "Social Network",
    icon: UsersRoundIcon,
    tiers: [1, 2, 3, 5],
    describe: (g) => `Be in ${plural(g, "crew")} at once`,
    badge: "bg-[#ffd84a] text-ink",
    fill: "[&>[data-slot=progress-indicator]]:bg-[#ffd84a]",
  },
]

/** Longest run of consecutive calendar weeks with at least one completion. */
function longestWeekStreak(events: XpEvent[]) {
  const weekMs = 7 * 86400000
  const weeks = [...new Set(events.map((e) => Math.round(startOfWeek(new Date(e.at)).getTime() / weekMs)))].sort((a, b) => a - b)
  let best = 0
  let run = 0
  weeks.forEach((w, i) => {
    run = i > 0 && w === weeks[i - 1] + 1 ? run + 1 : 1
    best = Math.max(best, run)
  })
  return best
}

export interface ProfileTotals {
  myEvents: XpEvent[]
  memories: Memory[]
  weeklyWins: number
  seasonWins: number
  crews: number
}

export function profileTotals(spaces: CrewSpace[]): ProfileTotals {
  let weeklyWins = 0
  let seasonWins = 0
  for (const s of spaces) {
    if (s.crew && s.week) {
      weeklyWins += weeklyWinners(s.members, s.events, s.crew.seasonStart, s.week.number).filter(
        (w) => w.winner.member.id === "me",
      ).length
    }
    seasonWins += s.pastSeasons.filter((p) => p.winnerId === "me").length
  }
  return {
    myEvents: spaces.flatMap((s) => s.events.filter((e) => e.memberId === "me")),
    memories: spaces.flatMap((s) => s.memories),
    weeklyWins,
    seasonWins,
    crews: spaces.filter((s) => s.crew).length,
  }
}

export function computeAchievements(t: ProfileTotals): Achievement[] {
  const count = (pred: (e: XpEvent) => boolean) => t.myEvents.filter(pred).length
  const values: Record<string, number> = {
    streak: longestWeekStreak(t.myEvents),
    xp: t.myEvents.reduce((s, e) => s + e.xp, 0),
    champion: t.weeklyWins,
    crown: t.seasonWins,
    social: count((e) => e.mode === "social"),
    academic: count((e) => e.mode === "academic"),
    outside: Math.floor(t.myEvents.reduce((s, e) => s + (e.outsideMinutes ?? 0), 0) / 60),
    explorer: count((e) => !!e.newPlace),
    unhinged: count((e) => e.difficulty === 3),
    photos: t.memories.filter((m) => m.photo).length,
    squad: t.memories.filter((m) => m.memberIds.length > 1).length,
    crews: t.crews,
  }
  return ACHIEVEMENTS.map((def) => {
    const value = values[def.id] ?? 0
    const level = def.tiers.filter((g) => value >= g).length
    const maxed = level === def.tiers.length
    return { def, value, level, maxed, goal: maxed ? def.tiers[def.tiers.length - 1] : def.tiers[level] }
  })
}
