import { createClient } from "@supabase/supabase-js"

import { EVERYONE_BONUS, FLASH_BONUS, questById, teamStyle } from "@/live/quests"

// Publishable key: safe to ship. The demo tables are open to it by design (see supabase/live-demo.sql).
const SUPABASE_URL = "https://xucereijpvrfppjzunhh.supabase.co"
const SUPABASE_KEY = "sb_publishable_Qe0-d7iIBobkDA1tQ1TBHQ_n9q6DSB7"

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
})

export type Phase = "lobby" | "teams" | "playing" | "ended"

export interface FlashDrop {
  id: string
  at: string
}

export interface Session {
  code: string
  phase: Phase
  duration_sec: number
  started_at: string | null
  survey_url: string | null
  flash: FlashDrop[] | null
  created_at: string
}

export interface Player {
  id: string
  session_code: string
  name: string
  team: number | null
  found: boolean
  joined_at: string
}

export interface Team {
  session_code: string
  idx: number
  name: string
}

export interface Completion {
  id: string
  session_code: string
  team: number
  quest_id: string
  player_id: string | null
  caption: string | null
  /** "pending" waits in the referee queue; "unchecked" went through without a referee. */
  ai_status: "pending" | "approved" | "unchecked" | null
  ai_reason: string | null
  created_at: string
}

export const REACTIONS = ["🔥", "😂", "😍", "👏", "🤯"] as const
export type ReactionEmoji = (typeof REACTIONS)[number]

/** One emoji from one player on one approved photo. */
export interface Reaction {
  id: string
  completion_id: string
  player_id: string
  emoji: ReactionEmoji
}

/** Tap to react, tap again to take it back. */
export async function toggleReaction(code: string, completionId: string, playerId: string, emoji: ReactionEmoji, on: boolean) {
  if (on) {
    const { error } = await supabase
      .from("demo_reactions")
      .insert({ session_code: code, completion_id: completionId, player_id: playerId, emoji })
    // Already reacted (double tap, or another tab): that's the state we wanted anyway.
    if (error && error.code !== "23505") throw new Error(error.message)
  } else {
    check(await supabase.from("demo_reactions").delete().eq("completion_id", completionId).eq("player_id", playerId).eq("emoji", emoji))
  }
}

/** Reaction totals for one photo, in display order, skipping emojis nobody used. */
export function reactionCounts(reactions: Reaction[], completionId: string) {
  const mine = reactions.filter((r) => r.completion_id === completionId)
  return REACTIONS.map((emoji) => ({ emoji, n: mine.filter((r) => r.emoji === emoji).length })).filter((c) => c.n > 0)
}

/** Every photo the referee looked at, pass or fail. */
export interface Attempt {
  id: string
  team: number
  player_id: string | null
  quest_id: string
  approved: boolean
  reason: string | null
  created_at: string
}

const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"

export function newCode() {
  return Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join("")
}

export function joinUrl(code: string) {
  return `${location.origin}/play/?s=${code}`
}

function check<T>({ data, error }: { data: T; error: { message: string } | null }) {
  if (error) throw new Error(error.message)
  return data
}

// ---- host ----

export async function createSession(opts: { durationSec: number; surveyUrl: string }) {
  const code = newCode()
  check(
    await supabase.from("demo_sessions").insert({
      code,
      duration_sec: opts.durationSec,
      survey_url: opts.surveyUrl.trim() || null,
      flash: [],
    }),
  )
  return code
}

export async function updateSession(code: string, patch: Partial<Omit<Session, "code" | "created_at">>) {
  check(await supabase.from("demo_sessions").update(patch).eq("code", code))
}

/** Shuffle everyone into `count` balanced teams and reveal them. */
export async function makeTeams(code: string, players: Player[], count: number) {
  const shuffled = [...players].sort(() => Math.random() - 0.5)
  check(await supabase.from("demo_teams").delete().eq("session_code", code).gte("idx", count))
  check(
    await supabase.from("demo_teams").upsert(
      Array.from({ length: count }, (_, idx) => ({ session_code: code, idx, name: teamStyle(idx).name })),
    ),
  )
  if (shuffled.length) {
    check(
      await supabase.from("demo_players").upsert(
        shuffled.map((p, i) => ({ id: p.id, session_code: code, name: p.name, team: i % count, found: false })),
      ),
    )
  }
  await updateSession(code, { phase: "teams" })
}

// ---- players ----

/** Late joiners go to the smallest team. */
export function smallestTeam(teams: Team[], players: Player[]) {
  if (!teams.length) return null
  const sizes = teams.map((t) => ({ idx: t.idx, n: players.filter((p) => p.team === t.idx).length }))
  return sizes.sort((a, b) => a.n - b.n || a.idx - b.idx)[0].idx
}

export async function joinSession(code: string, name: string) {
  const { data: teams } = await supabase.from("demo_teams").select("*").eq("session_code", code)
  const { data: players } = await supabase.from("demo_players").select("*").eq("session_code", code)
  const team = smallestTeam((teams ?? []) as Team[], (players ?? []) as Player[])
  const row = check(
    await supabase
      .from("demo_players")
      .insert({ session_code: code, name: name.trim().slice(0, 24), team })
      .select()
      .single(),
  )
  return row as Player
}

export async function updatePlayer(id: string, patch: Partial<Pick<Player, "team" | "found">>) {
  check(await supabase.from("demo_players").update(patch).eq("id", id))
}

export async function renameTeam(code: string, idx: number, name: string) {
  check(await supabase.from("demo_teams").update({ name: name.trim().slice(0, 28) }).eq("session_code", code).eq("idx", idx))
}

export class QuestTaken extends Error {}
export class RoundClosed extends Error {}

/** Posts a photo into the referee queue. The database marks it pending until a referee rules on it. */
export async function completeQuest(opts: {
  code: string
  team: number
  questId: string
  playerId: string
  caption: string
  photo: string
}) {
  const { data, error } = await supabase
    .from("demo_completions")
    .insert({
      session_code: opts.code,
      team: opts.team,
      quest_id: opts.questId,
      player_id: opts.playerId,
      caption: opts.caption.trim().slice(0, 140) || null,
    })
    .select()
    .single()
  if (error) {
    if (error.code === "23505") throw new QuestTaken("Your crew already posted this one")
    if (error.message.includes("round_closed")) throw new RoundClosed("The round is over")
    throw new Error(error.message)
  }
  const completion = data as Completion
  photoCache.set(completion.id, opts.photo)
  const photo = await supabase.from("demo_photos").insert({ completion_id: completion.id, session_code: opts.code, data: opts.photo })
  if (photo.error) {
    // A post without its photo would sit in the queue forever; take it back out.
    await supabase.from("demo_completions").delete().eq("id", completion.id)
    throw new Error(photo.error.message)
  }
  return completion
}

/**
 * The referee's call. A rejection takes the post down so the crew can retake it,
 * but keeps the photo on the verdict for the recap's blooper reel.
 */
export async function ruleOn(completion: Completion, approved: boolean, reason: string) {
  const photo = approved ? null : await loadPhoto(completion.id)
  check(
    await supabase.from("demo_attempts").insert({
      session_code: completion.session_code,
      team: completion.team,
      quest_id: completion.quest_id,
      player_id: completion.player_id,
      approved,
      reason,
      photo,
    }),
  )
  if (approved) {
    check(await supabase.from("demo_completions").update({ ai_status: "approved", ai_reason: reason }).eq("id", completion.id))
  } else {
    photoCache.delete(completion.id)
    check(await supabase.from("demo_completions").delete().eq("id", completion.id))
  }
}

/** Waiting on the referee: shown, but not worth XP yet. */
export const isPending = (c: Completion) => c.ai_status === "pending"

export async function undoQuest(completionId: string) {
  photoCache.delete(completionId)
  check(await supabase.from("demo_completions").delete().eq("id", completionId))
}

// ---- photos: immutable once posted, so each one is fetched once per device ----

const photoCache = new Map<string, string>()
const inflight = new Map<string, Promise<string | null>>()

export function cachedPhoto(completionId: string) {
  return photoCache.get(completionId) ?? null
}

/** The photo row lands just after its completion, so retry briefly before giving up. */
export function loadPhoto(completionId: string): Promise<string | null> {
  const hit = photoCache.get(completionId)
  if (hit) return Promise.resolve(hit)
  const pending = inflight.get(completionId)
  if (pending) return pending
  const run = (async () => {
    for (let attempt = 0; attempt < 8; attempt++) {
      const { data } = await supabase.from("demo_photos").select("data").eq("completion_id", completionId).maybeSingle()
      if (data?.data) {
        photoCache.set(completionId, data.data)
        return data.data as string
      }
      await new Promise((r) => setTimeout(r, 1500))
    }
    return null
  })().finally(() => inflight.delete(completionId))
  inflight.set(completionId, run)
  return run
}

/** Photos the referee said no to, for the blooper reel. Fetched once, at recap time. */
export async function loadBloopers(code: string) {
  const { data } = await supabase
    .from("demo_attempts")
    .select("id, team, quest_id, player_id, reason, photo, created_at")
    .eq("session_code", code)
    .eq("approved", false)
    .not("photo", "is", null)
    .order("created_at")
  return (data ?? []) as (Omit<Attempt, "approved"> & { photo: string })[]
}

// ---- scoring ----

export interface TeamScore {
  team: Team
  xp: number
  done: number
  rank: number
  /** Crewmates with at least one approved quest, out of the whole crew. */
  contributors: number
  size: number
}

export function completionXp(c: Completion, completions: Completion[]) {
  const quest = questById(c.quest_id)
  if (!quest || isPending(c)) return 0
  if (!quest.flash) return quest.xp
  const first = completions
    .filter((o) => o.quest_id === c.quest_id && !isPending(o))
    .sort((a, b) => a.created_at.localeCompare(b.created_at))[0]
  return quest.xp + (first?.id === c.id ? FLASH_BONUS : 0)
}

/** Standings. Pass the players to award the everyone's-in bonus once every crewmate has an approved quest. */
export function scoreboard(teams: Team[], completions: Completion[], players: Player[] = []): TeamScore[] {
  const rows = teams.map((team) => {
    const mine = completions.filter((c) => c.team === team.idx && !isPending(c))
    const crew = players.filter((p) => p.team === team.idx)
    const contributors = crew.filter((p) => mine.some((c) => c.player_id === p.id)).length
    const bonus = crew.length > 1 && contributors === crew.length ? EVERYONE_BONUS : 0
    return { team, xp: mine.reduce((sum, c) => sum + completionXp(c, completions), 0) + bonus, done: mine.length, rank: 0, contributors, size: crew.length }
  })
  rows.sort((a, b) => b.xp - a.xp || a.team.idx - b.team.idx)
  rows.forEach((r, i) => (r.rank = i > 0 && r.xp === rows[i - 1].xp ? rows[i - 1].rank : i + 1))
  return rows
}

export function roundEndsAt(session: Session) {
  return session.started_at ? new Date(session.started_at).getTime() + session.duration_sec * 1000 : null
}
