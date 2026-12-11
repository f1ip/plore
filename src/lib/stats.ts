import type { Member, Memory, Mode, XpEvent } from "@/lib/data"
import { addDays } from "@/lib/generate"

export type Period = "week" | "season" | "all"

export interface Standing {
  member: Member
  xp: number
  completed: number
  rank: number
}

export function standings(members: Member[], events: XpEvent[], since?: string): Standing[] {
  const scoped = since ? events.filter((e) => e.at >= since) : events
  const rows = members.map((member) => {
    const mine = scoped.filter((e) => e.memberId === member.id)
    return { member, xp: mine.reduce((s, e) => s + e.xp, 0), completed: mine.length, rank: 0 }
  })
  rows.sort((a, b) => b.xp - a.xp || a.member.name.localeCompare(b.member.name))
  rows.forEach((r, i) => {
    r.rank = i > 0 && rows[i - 1].xp === r.xp ? rows[i - 1].rank : i + 1
  })
  return rows
}

export interface Recap {
  completed: number
  places: number
  hoursOutside: number
  chaotic: number
  totalXp: number
  byMode: Record<Mode, number>
}

/** Crew-wide numbers. Shared challenges count once, not once per person tagged. */
export function recap(events: XpEvent[], since?: string): Recap {
  const scoped = since ? events.filter((e) => e.at >= since) : events
  const seen = new Set<string>()
  const unique = scoped.filter((e) => {
    const key = `${e.challengeId}|${e.at}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  const byMode: Record<Mode, number> = { social: 0, academic: 0, health: 0, wildcard: 0 }
  unique.forEach((e) => byMode[e.mode]++)
  return {
    completed: unique.length,
    places: unique.filter((e) => e.newPlace).length,
    hoursOutside: Math.round(unique.reduce((s, e) => s + (e.outsideMinutes ?? 0), 0) / 60),
    chaotic: unique.filter((e) => e.difficulty === 3).length,
    totalXp: scoped.reduce((s, e) => s + e.xp, 0),
    byMode,
  }
}

export interface Award {
  title: string
  blurb: string
  member: Member
  value: string
}

export function awards(members: Member[], events: XpEvent[], since?: string): Award[] {
  const scoped = since ? events.filter((e) => e.at >= since) : events
  const best = (score: (e: XpEvent) => number) => {
    let top: { member: Member; v: number } | null = null
    for (const member of members) {
      const v = scoped.filter((e) => e.memberId === member.id).reduce((s, e) => s + score(e), 0)
      if (v > 0 && (!top || v > top.v)) top = { member, v }
    }
    return top
  }
  const defs: [string, string, (e: XpEvent) => number, (v: number) => string][] = [
    ["MVP", "Most XP, no contest", (e) => e.xp, (v) => `${v.toLocaleString()} XP`],
    ["Social Butterfly", "Never met a stranger", (e) => (e.mode === "social" ? 1 : 0), (v) => `${v} side quests`],
    ["Big Brain", "Locked in all season", (e) => (e.mode === "academic" ? 1 : 0), (v) => `${v} study wins`],
    ["Touched Grass", "Most time outside", (e) => e.outsideMinutes ?? 0, (v) => `${Math.round(v / 60)} hrs outside`],
    ["Chaos Agent", "Unhinged challenges cleared", (e) => (e.difficulty === 3 ? 1 : 0), (v) => `${v} unhinged`],
    ["Explorer", "Always somewhere new", (e) => (e.newPlace ? 1 : 0), (v) => `${v} new places`],
  ]
  return defs.flatMap(([title, blurb, score, fmt]) => {
    const top = best(score)
    return top ? [{ title, blurb, member: top.member, value: fmt(top.v) }] : []
  })
}

export const XP_PER_LEVEL = 1000

export function level(xp: number) {
  return { level: Math.floor(xp / XP_PER_LEVEL) + 1, into: xp % XP_PER_LEVEL }
}

/** Consecutive weeks (ending this week or last) with at least one completion. */
export function weekStreak(events: XpEvent[], memberId: string, weekStart: string) {
  const weekMs = 7 * 86400000
  const start = new Date(weekStart).getTime()
  const active = new Set(
    events
      .filter((e) => e.memberId === memberId)
      .map((e) => Math.floor((new Date(e.at).getTime() - start) / weekMs)),
  )
  let k = active.has(0) ? 0 : -1
  let streak = 0
  while (active.has(k)) {
    streak++
    k--
  }
  return streak
}

export function topMemories(memories: Memory[], n: number) {
  return [...memories]
    .sort((a, b) => Number(!!b.photo) - Number(!!a.photo) || b.difficulty - a.difficulty || b.at.localeCompare(a.at))
    .slice(0, n)
}

/** Winner of each finished week this season, most recent first. */
export function weeklyWinners(members: Member[], events: XpEvent[], seasonStart: string, currentWeek: number) {
  const out: { number: number; start: string; winner: Standing }[] = []
  for (let n = currentWeek - 1; n >= 1; n--) {
    const start = addDays(new Date(seasonStart), (n - 1) * 7).toISOString()
    const end = addDays(new Date(start), 7).toISOString()
    const winner = standings(members, events.filter((e) => e.at < end), start)[0]
    if (winner && winner.xp > 0) out.push({ number: n, start, winner })
  }
  return out
}
