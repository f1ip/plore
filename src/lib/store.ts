import { del, get, set } from "idb-keyval"
import { create } from "zustand"
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware"

import {
  BANK,
  DEMO_CREW_NAMES,
  DEMO_FRIENDS,
  DEMO_NAMES,
  MEMBER_COLORS,
  SEASON,
  type Challenge,
  type Difficulty,
  type Member,
  type Memory,
  type Mode,
  type SeasonLength,
  type WeekChallenge,
  type Workload,
  type XpEvent,
} from "@/lib/data"
import {
  addDays,
  eventFrom,
  generateChallenges,
  inviteCode,
  rng,
  simulateFriends,
  startOfWeek,
  uid,
} from "@/lib/generate"

export interface Crew {
  id: string
  name: string
  code: string
  modes: Mode[]
  craziness: Difficulty
  workload: Workload
  season: SeasonLength
  seasonStart: string
  challengeCount: number
}

export interface Week {
  number: number
  start: string
  challenges: WeekChallenge[]
}

export interface PastSeason {
  start: string
  end: string
  winnerId: string
  winnerXp: number
  completed: number
}

export type ProPlan = "monthly" | "semester"

/** Everything that belongs to one crew. The active crew's space lives at the top level of the store. */
export interface CrewSpace {
  crew: Crew | null
  members: Member[]
  week: Week | null
  events: XpEvent[]
  memories: Memory[]
  customBank: Challenge[]
  pastSeasons: PastSeason[]
  simulatedUntil: string | null
  feedSeenAt: string | null
  /** The Group Pass covers a whole crew, so it's per crew. */
  pro: ProPlan | null
}

export type SavedCrew = CrewSpace & { crew: Crew; week: Week }

export interface CampusRequest {
  org: string
  school: string
  role: string
  email: string
  size: string
  plan: string
  at: string
}

interface Data extends CrewSpace {
  me: Member | null
  /** Crews you belong to other than the active one, keyed by crew id. */
  savedCrews: Record<string, SavedCrew>
  /** Early-access request for a campus or org plan. Device-wide. */
  campusRequest: CampusRequest | null
}

export interface CrewSetup {
  myName: string
  crewName: string
  modes: Mode[]
  craziness: Difficulty
  workload: Workload
  season: SeasonLength
  demoFriends: boolean
}

export interface Completion {
  photo?: string
  caption?: string
  place?: string
  memberIds: string[]
}

interface Actions {
  createCrew: (setup: CrewSetup) => void
  joinCrew: (myName: string, code: string) => void
  switchCrew: (crewId: string) => void
  leaveCrew: () => void
  setMe: (patch: Partial<Pick<Member, "name" | "photo">>) => void
  setProgress: (challengeId: string, progress: number) => void
  completeChallenge: (challengeId: string, completion: Completion) => Memory | null
  regenerateWeek: (opts: Pick<Crew, "modes" | "craziness" | "workload" | "challengeCount">) => void
  addToWeek: (challenge: Challenge) => void
  removeFromWeek: (challengeId: string) => void
  addCustom: (challenge: Omit<Challenge, "id" | "custom">) => Challenge
  updateCrew: (patch: Partial<Crew>) => void
  addMember: (name: string) => void
  tick: () => void
  dropNextWeek: () => void
  deleteMemory: (memoryId: string) => void
  markFeedSeen: () => void
  setPro: (plan: ProPlan | null) => void
  setCampusRequest: (request: CampusRequest | null) => void
  reset: () => void
}

export type State = Data & Actions & { hydrated: boolean }

const EMPTY_SPACE: CrewSpace = {
  crew: null,
  members: [],
  week: null,
  events: [],
  memories: [],
  customBank: [],
  pastSeasons: [],
  simulatedUntil: null,
  feedSeenAt: null,
  pro: null,
}

const EMPTY: Data = { ...EMPTY_SPACE, me: null, savedCrews: {}, campusRequest: null }

function spaceOf(s: CrewSpace): CrewSpace {
  const out = {} as Record<string, unknown>
  for (const key of Object.keys(EMPTY_SPACE) as (keyof CrewSpace)[]) out[key] = s[key]
  return out as unknown as CrewSpace
}

/** Saved crews plus the active one, so a new crew can take over the top level. */
function withActiveSaved(s: Data): Record<string, SavedCrew> {
  if (!s.crew || !s.week) return s.savedCrews
  return { ...s.savedCrews, [s.crew.id]: spaceOf(s) as SavedCrew }
}

/** Every crew space, active first. */
export function allSpaces(s: Data): CrewSpace[] {
  return [...(s.crew ? [spaceOf(s)] : []), ...Object.values(s.savedCrews)]
}

function meFor(existing: Member | null, name: string): Member {
  return existing ?? { id: "me", name: name.trim() || "You", color: MEMBER_COLORS[0] }
}

function demoCast(seed: number, count: number): Member[] {
  const rand = rng(seed)
  const names = [...DEMO_NAMES].sort(() => rand() - 0.5).slice(0, count)
  const colors = MEMBER_COLORS.slice(1)
  return names.map((name, i) => ({ id: uid(), name, color: colors[i % colors.length], demo: true }))
}

const idbStorage: StateStorage = {
  getItem: async (name) => (await get<string>(name)) ?? null,
  setItem: (name, value) => set(name, value),
  removeItem: (name) => del(name),
}

const seedFrom = (s: string) => [...s].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261)

export function seasonEnd(crew: Crew) {
  return addDays(new Date(crew.seasonStart), SEASON[crew.season].weeks * 7)
}

function makeWeek(crew: Crew, number: number, start: Date, pool: Challenge[]): Week {
  return {
    number,
    start: start.toISOString(),
    challenges: generateChallenges({
      modes: crew.modes,
      craziness: crew.craziness,
      workload: crew.workload,
      count: crew.challengeCount,
      seed: seedFrom(crew.code + number + start.toISOString()),
      pool,
    }),
  }
}

const DEMO_CAPTIONS = [
  "we did NOT plan this",
  "core memory unlocked",
  "10/10 would do again",
  "the group chat will never recover",
  "touch grass: achieved",
  "someone tell the professor",
]

export const useStore = create<State>()(
  persist(
    (setState, getState) => ({
      ...EMPTY,
      hydrated: false,

      createCrew: (setup) => {
        const s = getState()
        const now = new Date()
        const me = meFor(s.me, setup.myName)
        const firstCrew = !s.crew && !Object.keys(s.savedCrews).length
        const friends: Member[] = !setup.demoFriends
          ? []
          : firstCrew
            ? DEMO_FRIENDS.map((f) => ({ ...f, id: uid() }))
            : demoCast(seedFrom(uid()), 4)
        const crew: Crew = {
          id: uid(),
          name: setup.crewName.trim() || "The Crew",
          code: inviteCode(),
          modes: setup.modes,
          craziness: setup.craziness,
          workload: setup.workload,
          season: setup.season,
          seasonStart: startOfWeek(now).toISOString(),
          challengeCount: 5,
        }
        const pool = BANK.filter((c) => crew.modes.includes(c.mode))
        setState({
          ...EMPTY_SPACE,
          me,
          savedCrews: withActiveSaved(s),
          crew,
          members: [me, ...friends],
          week: makeWeek(crew, 1, startOfWeek(now), BANK),
          events: simulateFriends(friends, startOfWeek(now), now, seedFrom(crew.code), pool, 1),
          simulatedUntil: now.toISOString(),
        })
      },

      joinCrew: (myName, rawCode) => {
        const s = getState()
        const code = rawCode.toUpperCase()
        // Already in it? Just switch over.
        if (s.crew?.code === code) return
        const existing = Object.values(s.savedCrews).find((c) => c.crew.code === code)
        if (existing) return getState().switchCrew(existing.crew.id)

        // No backend yet: any code drops you into a sample crew that's mid-season.
        const now = new Date()
        const me = meFor(s.me, myName)
        const firstCrew = !s.crew && !Object.keys(s.savedCrews).length
        const friends = firstCrew ? DEMO_FRIENDS.map((f) => ({ ...f, id: uid() })) : demoCast(seedFrom(code), 4)
        const thisWeek = startOfWeek(now)
        const seasonStart = addDays(thisWeek, -21)
        const takenNames = new Set(Object.values(s.savedCrews).map((c) => c.crew.name).concat(s.crew?.name ?? []))
        const freeNames = DEMO_CREW_NAMES.filter((n) => !takenNames.has(n))
        const crew: Crew = {
          id: uid(),
          name: freeNames.length ? freeNames[Math.abs(seedFrom(code)) % freeNames.length] : `Crew ${code}`,
          code,
          modes: ["social", "academic", "health", "wildcard"],
          craziness: 2,
          workload: "normal",
          season: "quarter",
          seasonStart: seasonStart.toISOString(),
          challengeCount: 5,
        }
        const rand = rng(seedFrom(code))
        const myEvents: XpEvent[] = []
        const memories: Memory[] = []
        for (let i = 0; i < 9; i++) {
          const c = BANK[Math.floor(rand() * BANK.length)]
          const at = new Date(seasonStart.getTime() + rand() * (thisWeek.getTime() - seasonStart.getTime()))
          const ev = eventFrom(c, "me", at, false)
          const crewmates = friends.filter(() => rand() > 0.5).map((f) => f.id)
          myEvents.push(ev)
          memories.push({
            id: uid(),
            eventId: ev.id,
            challengeId: c.id,
            title: c.title,
            mode: c.mode,
            xp: c.xp,
            at: ev.at,
            caption: DEMO_CAPTIONS[i % DEMO_CAPTIONS.length],
            memberIds: ["me", ...crewmates],
            difficulty: c.difficulty,
          })
        }
        setState({
          ...EMPTY_SPACE,
          me,
          savedCrews: withActiveSaved(s),
          crew,
          members: [me, ...friends],
          week: makeWeek(crew, 4, thisWeek, BANK),
          events: [...simulateFriends(friends, seasonStart, now, seedFrom(code)), ...myEvents],
          memories: memories.sort((a, b) => b.at.localeCompare(a.at)),
          simulatedUntil: now.toISOString(),
        })
      },

      switchCrew: (crewId) => {
        const s = getState()
        const target = s.savedCrews[crewId]
        if (!target) return
        const savedCrews = withActiveSaved(s)
        delete savedCrews[crewId]
        setState({ ...EMPTY_SPACE, ...target, savedCrews })
        getState().tick()
      },

      leaveCrew: () => {
        const s = getState()
        const [next, ...rest] = Object.values(s.savedCrews)
        if (!next) return setState({ ...EMPTY_SPACE, savedCrews: {} })
        setState({
          ...EMPTY_SPACE,
          ...next,
          savedCrews: Object.fromEntries(rest.map((c) => [c.crew.id, c])),
        })
        getState().tick()
      },

      setMe: (patch) => {
        const s = getState()
        if (!s.me) return
        const me = { ...s.me, ...patch }
        // Each crew keeps its own copy of you in its member list; keep them all in sync.
        const swap = (members: Member[]) => members.map((m) => (m.id === "me" ? { ...m, ...patch } : m))
        setState({
          me,
          members: swap(s.members),
          savedCrews: Object.fromEntries(
            Object.entries(s.savedCrews).map(([id, c]) => [id, { ...c, members: swap(c.members) }]),
          ),
        })
      },

      setProgress: (challengeId, progress) => {
        const week = getState().week
        if (!week) return
        setState({
          week: {
            ...week,
            challenges: week.challenges.map((c) =>
              c.id === challengeId && !c.completedAt
                ? { ...c, progress: Math.max(0, Math.min(c.target, progress)) }
                : c,
            ),
          },
        })
      },

      completeChallenge: (challengeId, completion) => {
        const { week, events, memories } = getState()
        const challenge = week?.challenges.find((c) => c.id === challengeId)
        if (!week || !challenge || challenge.completedAt) return null
        const now = new Date()
        const memberIds = Array.from(new Set(["me", ...completion.memberIds]))
        // Everyone tagged on a challenge earns the XP — it's a crew game.
        const newEvents = memberIds.map((id) => eventFrom(challenge, id, now, !!completion.photo))
        const memory: Memory = {
          id: uid(),
          eventId: newEvents[0].id,
          challengeId: challenge.id,
          title: challenge.title,
          mode: challenge.mode,
          xp: challenge.xp,
          at: now.toISOString(),
          caption: completion.caption?.trim() ?? "",
          place: completion.place?.trim() || undefined,
          photo: completion.photo,
          memberIds,
          difficulty: challenge.difficulty,
        }
        setState({
          week: {
            ...week,
            challenges: week.challenges.map((c) =>
              c.id === challengeId ? { ...c, progress: c.target, completedAt: now.toISOString() } : c,
            ),
          },
          events: [...events, ...newEvents],
          memories: [memory, ...memories],
        })
        return memory
      },

      regenerateWeek: (opts) => {
        const { crew, week, customBank } = getState()
        if (!crew || !week) return
        const nextCrew = { ...crew, ...opts }
        const kept = week.challenges.filter((c) => c.completedAt)
        const fresh = generateChallenges({
          modes: nextCrew.modes,
          craziness: nextCrew.craziness,
          workload: nextCrew.workload,
          count: Math.max(0, nextCrew.challengeCount - kept.length),
          seed: seedFrom(uid()),
          pool: [...BANK, ...customBank],
          exclude: kept.map((c) => c.id),
        })
        setState({ crew: nextCrew, week: { ...week, challenges: [...kept, ...fresh] } })
      },

      addToWeek: (challenge) => {
        const week = getState().week
        if (!week || week.challenges.some((c) => c.id === challenge.id)) return
        setState({ week: { ...week, challenges: [...week.challenges, { ...challenge, progress: 0 }] } })
      },

      removeFromWeek: (challengeId) => {
        const week = getState().week
        if (!week) return
        setState({ week: { ...week, challenges: week.challenges.filter((c) => c.id !== challengeId) } })
      },

      addCustom: (draft) => {
        const challenge: Challenge = { ...draft, id: `custom-${uid()}`, custom: true }
        setState({ customBank: [challenge, ...getState().customBank] })
        getState().addToWeek(challenge)
        return challenge
      },

      updateCrew: (patch) => {
        const crew = getState().crew
        if (crew) setState({ crew: { ...crew, ...patch } })
      },

      addMember: (name) => {
        const members = getState().members
        setState({
          members: [
            ...members,
            { id: uid(), name: name.trim(), color: MEMBER_COLORS[members.length % MEMBER_COLORS.length] },
          ],
        })
      },

      /** Catches the app up to "now": simulated friend activity, week rollover, season rollover. */
      tick: () => {
        const s = getState()
        if (!s.crew || !s.week) return
        const now = new Date()
        let { crew, week, events, pastSeasons } = s
        const friends = s.members.filter((m) => m.demo)

        const since = s.simulatedUntil ? new Date(s.simulatedUntil) : now
        if (friends.length && now.getTime() - since.getTime() > 30 * 60000) {
          events = [...events, ...simulateFriends(friends, since, now, seedFrom(since.toISOString()))]
        }

        const end = seasonEnd(crew)
        if (now >= end) {
          const seasonEvents = events.filter((e) => e.at >= crew.seasonStart && e.at < end.toISOString())
          const totals = new Map<string, number>()
          seasonEvents.forEach((e) => totals.set(e.memberId, (totals.get(e.memberId) ?? 0) + e.xp))
          const [winnerId, winnerXp] = [...totals.entries()].sort((a, b) => b[1] - a[1])[0] ?? ["me", 0]
          pastSeasons = [
            { start: crew.seasonStart, end: end.toISOString(), winnerId, winnerXp, completed: seasonEvents.length },
            ...pastSeasons,
          ]
          crew = { ...crew, seasonStart: startOfWeek(now).toISOString() }
          week = makeWeek(crew, 1, startOfWeek(now), [...BANK, ...s.customBank])
        } else {
          const elapsedWeeks = Math.floor((now.getTime() - new Date(week.start).getTime()) / (7 * 86400000))
          if (elapsedWeeks >= 1) {
            week = makeWeek(crew, week.number + elapsedWeeks, startOfWeek(now), [...BANK, ...s.customBank])
          }
        }
        setState({ crew, week, events, pastSeasons, simulatedUntil: now.toISOString() })
      },

      dropNextWeek: () => {
        const { crew, week, customBank } = getState()
        if (!crew || !week) return
        // Shift history back a week so "now" lands in a fresh week without time travel.
        const shift = (iso: string) => addDays(new Date(iso), -7).toISOString()
        const s = getState()
        const shiftedCrew = { ...crew, seasonStart: shift(crew.seasonStart) }
        setState({
          crew: shiftedCrew,
          events: s.events.map((e) => ({ ...e, at: shift(e.at) })),
          memories: s.memories.map((m) => ({ ...m, at: shift(m.at) })),
          week: makeWeek(shiftedCrew, week.number + 1, new Date(week.start), [...BANK, ...customBank]),
        })
      },

      deleteMemory: (memoryId) => setState({ memories: getState().memories.filter((m) => m.id !== memoryId) }),

      markFeedSeen: () => setState({ feedSeenAt: new Date().toISOString() }),

      setPro: (plan) => setState({ pro: plan }),

      setCampusRequest: (campusRequest) => setState({ campusRequest }),

      reset: () => setState({ ...EMPTY }),
    }),
    {
      name: "plore",
      version: 2,
      // v1 had a single crew and no ids.
      migrate: (persisted, version) => {
        const state = persisted as Partial<Data>
        if (version < 2) {
          state.savedCrews = {}
          if (state.crew && !state.crew.id) state.crew = { ...state.crew, id: uid() }
        }
        return state as State
      },
      storage: createJSONStorage(() => idbStorage),
      partialize: ({ hydrated: _hydrated, ...rest }) => {
        const data: Partial<State> = {}
        for (const key of Object.keys(EMPTY) as (keyof Data)[]) (data as Record<string, unknown>)[key] = rest[key]
        return data
      },
      onRehydrateStorage: () => () => {
        useStore.setState({ hydrated: true })
      },
    },
  ),
)

export const useCrewPool = () => {
  const customBank = useStore((s) => s.customBank)
  return [...customBank, ...BANK]
}
