import { useCallback, useEffect, useRef, useState } from "react"

import {
  cachedPhoto,
  loadPhoto,
  supabase,
  type Attempt,
  type Completion,
  type Reaction,
  type Player,
  type Session,
  type Team,
} from "@/live/api"

export interface LiveState {
  loaded: boolean
  session: Session | null
  players: Player[]
  teams: Team[]
  completions: Completion[]
  attempts: Attempt[]
  reactions: Reaction[]
  /** Last fetch failed (offline, bad wifi). Data is the last good copy. */
  offline: boolean
}

const EMPTY: LiveState = { loaded: false, session: null, players: [], teams: [], completions: [], attempts: [], reactions: [], offline: false }

/**
 * Everything about one session, kept current. Realtime pushes trigger a refetch;
 * a slow poll covers missed pushes (and deletes, which realtime can't filter by session).
 */
export function useLive(code: string | null) {
  const [state, setState] = useState<LiveState>(EMPTY)
  const seq = useRef(0)
  const loadRef = useRef<() => Promise<void>>(async () => {})

  useEffect(() => {
    if (!code) return
    let alive = true
    let debounce: ReturnType<typeof setTimeout> | undefined

    const load = async () => {
      const mine = ++seq.current
      try {
        const [s, p, t, c, a, r] = await Promise.all([
          supabase.from("demo_sessions").select("*").eq("code", code).maybeSingle(),
          supabase.from("demo_players").select("*").eq("session_code", code).order("joined_at"),
          supabase.from("demo_teams").select("*").eq("session_code", code).order("idx"),
          supabase.from("demo_completions").select("*").eq("session_code", code).order("created_at"),
          supabase.from("demo_attempts").select("id, team, quest_id, player_id, approved, reason, created_at").eq("session_code", code).order("created_at"),
          supabase.from("demo_reactions").select("id, completion_id, player_id, emoji").eq("session_code", code).order("created_at"),
        ])
        // Reactions are optional: a database without the table still runs the game.
        const error = s.error ?? p.error ?? t.error ?? c.error ?? a.error
        if (error) throw error
        // A newer fetch already landed; don't roll back to older data.
        if (!alive || mine < seq.current) return
        setState({
          loaded: true,
          session: s.data as Session | null,
          players: (p.data ?? []) as Player[],
          teams: (t.data ?? []) as Team[],
          completions: (c.data ?? []) as Completion[],
          attempts: (a.data ?? []) as Attempt[],
          reactions: (r.data ?? []) as Reaction[],
          offline: false,
        })
      } catch {
        if (alive && mine === seq.current) setState((prev) => ({ ...prev, loaded: true, offline: true }))
      }
    }
    loadRef.current = load

    const soon = () => {
      clearTimeout(debounce)
      debounce = setTimeout(load, 120)
    }

    load()
    const channel = supabase.channel(`plore-live-${code}`)
    channel.on("postgres_changes", { event: "*", schema: "public", table: "demo_sessions", filter: `code=eq.${code}` }, soon)
    for (const table of ["demo_players", "demo_teams", "demo_completions", "demo_attempts", "demo_reactions"]) {
      channel.on("postgres_changes", { event: "*", schema: "public", table, filter: `session_code=eq.${code}` }, soon)
    }
    channel.subscribe()

    const poll = setInterval(load, 4000)
    const onVisible = () => document.visibilityState === "visible" && load()
    document.addEventListener("visibilitychange", onVisible)
    window.addEventListener("online", load)

    return () => {
      alive = false
      clearTimeout(debounce)
      clearInterval(poll)
      document.removeEventListener("visibilitychange", onVisible)
      window.removeEventListener("online", load)
      supabase.removeChannel(channel)
    }
  }, [code])

  const refresh = useCallback(() => loadRef.current(), [])
  return { ...state, refresh }
}

/** Re-renders every `ms` so countdowns tick. */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}

export function usePhoto(completionId: string | null) {
  const [photo, setPhoto] = useState(() => (completionId ? cachedPhoto(completionId) : null))
  useEffect(() => {
    if (!completionId) return
    let alive = true
    loadPhoto(completionId).then((p) => alive && setPhoto(p))
    return () => {
      alive = false
    }
  }, [completionId])
  return photo
}

export function formatClock(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`
}
