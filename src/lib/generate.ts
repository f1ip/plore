import {
  BANK,
  MODE_ORDER,
  type Challenge,
  type Difficulty,
  type Member,
  type Mode,
  type WeekChallenge,
  type Workload,
  type XpEvent,
} from "@/lib/data"

export function uid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID()
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

/** Small deterministic PRNG so a crew's week is reproducible from its seed. */
export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function inviteCode(rand: () => number = Math.random) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  return Array.from({ length: 6 }, () => alphabet[Math.floor(rand() * alphabet.length)]).join("")
}

const MODE_WEIGHT: Record<Workload, Record<Mode, number>> = {
  light: { social: 2, academic: 0.6, health: 1.2, wildcard: 2 },
  normal: { social: 1, academic: 1, health: 1, wildcard: 1 },
  exam: { social: 0.6, academic: 3, health: 1.4, wildcard: 0.4 },
}

const DIFF_WEIGHT: Record<Difficulty, Record<Difficulty, number>> = {
  1: { 1: 3, 2: 1, 3: 0.15 },
  2: { 1: 1.2, 2: 2.5, 3: 1 },
  3: { 1: 0.5, 2: 1.4, 3: 3 },
}

function pickWeighted<T>(items: T[], weight: (t: T) => number, rand: () => number) {
  const total = items.reduce((s, t) => s + weight(t), 0)
  let r = rand() * total
  for (const t of items) {
    r -= weight(t)
    if (r <= 0) return t
  }
  return items[items.length - 1]
}

export interface GenerateOptions {
  modes: Mode[]
  craziness: Difficulty
  workload: Workload
  count: number
  seed: number
  pool?: Challenge[]
  exclude?: string[]
}

/** Builds a week's bucket list, tailored to the crew's modes, vibe and workload. */
export function generateChallenges(opts: GenerateOptions): WeekChallenge[] {
  const rand = rng(opts.seed)
  const modes = opts.modes.length ? opts.modes : MODE_ORDER
  let pool = (opts.pool ?? BANK).filter(
    (c) => modes.includes(c.mode) && !opts.exclude?.includes(c.id),
  )
  const weight = (c: Challenge) =>
    MODE_WEIGHT[opts.workload][c.mode] *
    DIFF_WEIGHT[opts.craziness][c.difficulty] *
    (c.sponsor ? 0.6 : 1)

  const picked: Challenge[] = []
  const take = (c: Challenge) => {
    picked.push(c)
    pool = pool.filter((p) => p.id !== c.id)
  }

  // Guarantee every chosen mode shows up at least once, in workload priority order.
  const byPriority = [...modes].sort(
    (a, b) => MODE_WEIGHT[opts.workload][b] - MODE_WEIGHT[opts.workload][a],
  )
  for (const mode of byPriority) {
    if (picked.length >= opts.count) break
    const options = pool.filter((c) => c.mode === mode)
    if (options.length) take(pickWeighted(options, weight, rand))
  }
  while (picked.length < opts.count && pool.length) take(pickWeighted(pool, weight, rand))

  return picked
    .sort((a, b) => MODE_ORDER.indexOf(a.mode) - MODE_ORDER.indexOf(b.mode))
    .map((c) => ({ ...c, progress: 0 }))
}

export function startOfWeek(d: Date) {
  const out = new Date(d)
  out.setHours(0, 0, 0, 0)
  out.setDate(out.getDate() - ((out.getDay() + 6) % 7))
  return out
}

export function addDays(d: Date, days: number) {
  const out = new Date(d)
  out.setDate(out.getDate() + days)
  return out
}

const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" })

export function weekRangeLabel(startISO: string) {
  const start = new Date(startISO)
  return `${fmt.format(start)} – ${fmt.format(addDays(start, 6))}`.toUpperCase()
}

export function relativeTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.round(diff / 60000)
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.round(hrs / 24)
  if (days < 7) return `${days}d ago`
  return fmt.format(new Date(iso))
}

export function eventFrom(c: Challenge, memberId: string, at: Date, photo?: boolean): XpEvent {
  return {
    id: uid(),
    memberId,
    challengeId: c.id,
    title: c.title,
    mode: c.mode,
    xp: c.xp,
    at: at.toISOString(),
    difficulty: c.difficulty,
    newPlace: c.newPlace,
    outsideMinutes: c.outsideMinutes,
    photo: photo ?? c.photo,
  }
}

/**
 * Demo crews have no backend, so friends' activity is simulated: each friend
 * finishes a handful of challenges per week between `from` and `to`.
 */
export function simulateFriends(
  friends: Member[],
  from: Date,
  to: Date,
  seed: number,
  pool: Challenge[] = BANK,
  minPerWeek = 0,
): XpEvent[] {
  const rand = rng(seed)
  const end = Math.min(to.getTime(), Date.now())
  const events: XpEvent[] = []
  for (let wk = startOfWeek(from); wk.getTime() < end; wk = addDays(wk, 7)) {
    const wkStart = Math.max(wk.getTime(), from.getTime())
    const wkEnd = Math.min(addDays(wk, 7).getTime(), end)
    if (wkEnd <= wkStart) continue
    for (const friend of friends) {
      const span = (wkEnd - wkStart) / (7 * 86400000)
      const n = Math.max(minPerWeek, Math.round((2 + rand() * 4) * span))
      for (let i = 0; i < n; i++) {
        const c = pool[Math.floor(rand() * pool.length)]
        const at = new Date(wkStart + rand() * (wkEnd - wkStart))
        events.push(eventFrom(c, friend.id, at, c.photo && rand() > 0.3))
      }
    }
  }
  return events
}
