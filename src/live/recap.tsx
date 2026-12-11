import { useCallback, useEffect, useMemo, useState } from "react"
import { ChevronLeftIcon, ChevronRightIcon, CrownIcon, PauseIcon, PlayIcon, ScanEyeIcon, XIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { rng } from "@/lib/generate"
import { Logo, MemoryImage, Sparkle } from "@/components/brand"
import { ReactionChips } from "@/live/parts"
import { isPending, loadBloopers, loadPhoto, reactionCounts, scoreboard, type Completion, type Reaction, type TeamScore } from "@/live/api"
import { LEVEL, questById, teamStyle } from "@/live/quests"
import { type useLive, usePhoto } from "@/live/use-live"

type Live = ReturnType<typeof useLive>

interface Slide {
  key: string
  /** Auto-advance after this long; null waits on the last slide. */
  ms: number | null
  render: () => React.ReactNode
}

/**
 * The end-of-round story: crews from last place to first, each crew's photos as polaroids,
 * then the winner and a wall of every photo. Plays on the projector (`wide`) or a phone.
 */
export function Recap({
  live,
  wide,
  highlight,
  finale,
  onClose,
}: {
  live: Live
  wide?: boolean
  /** Your crew on a phone, so its title card says so. */
  highlight?: number | null
  /** Extra content on the last slide: the survey QR on the projector, the survey button on a phone. */
  finale?: React.ReactNode
  onClose: () => void
}) {
  const session = live.session!
  const posts = useMemo(() => live.completions.filter((c) => !isPending(c)), [live.completions])
  const board = useMemo(() => scoreboard(live.teams, live.completions, live.players), [live.teams, live.completions, live.players])
  const name = useCallback((id: string | null) => live.players.find((p) => p.id === id)?.name, [live.players])

  // Warm every photo before its slide comes up.
  useEffect(() => {
    posts.forEach((c) => loadPhoto(c.id))
  }, [posts])

  // Rejected photos arrive while the intro plays; their slide sits near the end, so the index never jumps.
  const [bloopers, setBloopers] = useState<Blooper[]>([])
  useEffect(() => {
    let alive = true
    loadBloopers(session.code).then((b) => alive && setBloopers(b))
    return () => {
      alive = false
    }
  }, [session.code])

  const slides = useMemo<Slide[]>(() => {
    const started = session.started_at ? new Date(session.started_at).getTime() : 0
    const rejections = live.attempts.filter((a) => !a.approved).length
    const out: Slide[] = [
      {
        key: "intro",
        ms: 4500,
        render: () => <Intro wide={wide} crews={board.length} posts={posts.length} people={live.players.length} rejections={rejections} />,
      },
    ]
    // Last place first: the reveal builds to the winner, and last place gets roasted on the way.
    const last = board.length > 1 ? board[board.length - 1] : null
    for (const row of [...board].reverse()) {
      const photos = posts.filter((c) => c.team === row.team.idx)
      const roast =
        last && row.team.idx === last.team.idx && board[0].xp > row.xp
          ? roastFor(row, board[0], live.attempts.filter((a) => a.team === row.team.idx && !a.approved).length, seedOf(session.code))
          : null
      out.push({
        key: `team-${row.team.idx}`,
        ms: roast ? 6500 : 3500,
        render: () => (
          <TeamCard
            wide={wide}
            row={row}
            total={board.length}
            mine={row.team.idx === highlight}
            members={live.players.filter((p) => p.team === row.team.idx).map((p) => p.name)}
            roast={roast}
          />
        ),
      })
      photos.forEach((c, i) =>
        out.push({
          key: c.id,
          ms: 4500,
          render: () => (
            <PhotoSlide
              wide={wide}
              completion={c}
              teamName={row.team.name}
              by={name(c.player_id)}
              at={started ? new Date(c.created_at).getTime() - started : null}
              n={i + 1}
              of={photos.length}
            />
          ),
        }),
      )
    }
    if (bloopers.length) {
      out.push({
        key: "bloopers",
        ms: Math.min(14000, 6000 + bloopers.length * 900),
        render: () => <Bloopers wide={wide} bloopers={bloopers} teams={live.teams} />,
      })
    }
    // The room votes too: the most-reacted photo gets a moment before the winner.
    const favorite = posts
      .map((c) => ({ c, n: live.reactions.filter((r) => r.completion_id === c.id).length }))
      .sort((a, b) => b.n - a.n)[0]
    if (favorite && favorite.n > 0) {
      out.push({
        key: "favorite",
        ms: 6000,
        render: () => (
          <Favorite
            wide={wide}
            completion={favorite.c}
            teamName={live.teams.find((t) => t.idx === favorite.c.team)?.name ?? teamStyle(favorite.c.team).name}
            by={name(favorite.c.player_id)}
            reactions={live.reactions}
          />
        ),
      })
    }
    if (board[0] && board[0].xp > 0) out.push({ key: "winner", ms: 6000, render: () => <Winner wide={wide} row={board[0]} /> })
    out.push({
      key: "wall",
      ms: null,
      render: () => <Wall wide={wide} posts={posts} teams={live.teams} reactions={live.reactions} finale={finale} />,
    })
    return out
  }, [board, posts, bloopers, live.players, live.teams, live.attempts, live.reactions, session.started_at, wide, highlight, finale, name])

  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const at = Math.min(index, slides.length - 1)
  const slide = slides[at]
  const next = useCallback(() => setIndex((i) => Math.min(i + 1, slides.length - 1)), [slides.length])
  const prev = useCallback(() => setIndex((i) => Math.max(i - 1, 0)), [])

  useEffect(() => {
    if (paused || slide.ms === null) return
    const id = setTimeout(next, slide.ms)
    return () => clearTimeout(id)
  }, [at, paused, slide.ms, next])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next()
      else if (e.key === "ArrowLeft") prev()
      else if (e.key === " ") {
        e.preventDefault()
        setPaused((p) => !p)
      } else if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [next, prev, onClose])

  return (
    <div className="dark fixed inset-0 z-[60] overflow-hidden bg-ink text-paper" role="dialog" aria-label="Round recap">
      {/* Chrome inverts against the slide, so it stays visible on lime and white crews too. */}
      <div className={cn("absolute inset-x-0 top-0 z-20 flex gap-1 mix-blend-difference", wide ? "px-8 pt-5" : "px-3 pt-3")}>
        {slides.map((s, i) => (
          <span key={s.key} className="h-1 flex-1 overflow-hidden rounded-full bg-paper/20">
            <span
              className={cn("block h-full origin-left bg-paper", i < at ? "scale-x-100" : "scale-x-0")}
              style={
                i === at && s.ms
                  ? { animation: `story-progress ${s.ms}ms linear forwards`, animationPlayState: paused ? "paused" : "running" }
                  : i === at
                    ? { transform: "scaleX(1)" }
                    : undefined
              }
            />
          </span>
        ))}
      </div>
      <div className={cn("absolute right-0 z-30 flex gap-2 mix-blend-difference", wide ? "top-10 px-8" : "top-6 px-3")}>
        <button
          aria-label={paused ? "Play" : "Pause"}
          onClick={() => setPaused(!paused)}
          className="grid size-10 place-items-center rounded-full bg-paper/10 hover:bg-paper/20"
        >
          {paused ? <PlayIcon className="size-5" /> : <PauseIcon className="size-5" />}
        </button>
        <button aria-label="Close recap" onClick={onClose} className="grid size-10 place-items-center rounded-full bg-paper/10 hover:bg-paper/20">
          <XIcon className="size-5" />
        </button>
      </div>

      {/* Tap zones: left third goes back, the rest goes forward. The wall stays put so its buttons work. */}
      {slide.ms !== null && (
        <>
          <button aria-label="Previous" className="absolute inset-y-0 left-0 z-10 w-1/3 cursor-w-resize" onClick={prev} />
          <button aria-label="Next" className="absolute inset-y-0 right-0 z-10 w-2/3 cursor-e-resize" onClick={next} />
        </>
      )}
      {wide && (
        <div className="absolute bottom-6 left-8 z-20 flex items-center gap-3 font-mono text-xs tracking-widest text-paper/40 uppercase mix-blend-difference">
          <ChevronLeftIcon className="size-4" />
          <ChevronRightIcon className="size-4" />
          arrow keys · space to pause · esc to close
        </div>
      )}

      <div key={slide.key} className="animate-in fade-in absolute inset-0 duration-500">
        {slide.render()}
      </div>
    </div>
  )
}

// ---------- slides ----------

function Intro({ wide, crews, posts, people, rejections }: { wide?: boolean; crews: number; posts: number; people: number; rejections: number }) {
  const stats = [
    [people, people === 1 ? "player" : "players"],
    [crews, crews === 1 ? "crew" : "crews"],
    [posts, posts === 1 ? "quest done" : "quests done"],
    [rejections, rejections === 1 ? "referee rejection" : "referee rejections"],
  ] as const
  return (
    <div
      className="flex size-full flex-col justify-center"
      style={{ background: "radial-gradient(120% 70% at 50% 30%, #ffb36b 0%, #ff684a 24%, #8c3a4f 50%, #2a1a2e 74%, #171719 92%)" }}
    >
      <div className={cn("mx-auto w-full", wide ? "max-w-6xl px-16" : "px-7")}>
        <Logo className={cn("text-paper", wide ? "text-5xl" : "text-3xl")} dotClassName="bg-lime" />
        <h1 className={cn("font-display animate-badge-pop mt-6 uppercase", wide ? "text-[10rem]" : "text-7xl")}>
          That's
          <br />
          time<span className="text-lime">.</span>
        </h1>
        <div className={cn("mt-10 grid gap-4", wide ? "grid-cols-4" : "grid-cols-2")}>
          {stats.map(([n, label], i) => (
            <div key={label} className="animate-in fade-in slide-in-from-bottom-4 fill-mode-both duration-700" style={{ animationDelay: `${600 + i * 250}ms` }}>
              <p className={cn("font-display tabular-nums", wide ? "text-7xl" : "text-5xl")}>{n}</p>
              <p className={cn("text-paper/75", wide ? "text-xl" : "text-sm")}>{label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function TeamCard({
  wide,
  row,
  total,
  mine,
  members,
  roast,
}: {
  wide?: boolean
  row: TeamScore
  total: number
  mine?: boolean
  members: string[]
  roast?: string | null
}) {
  const style = teamStyle(row.team.idx)
  return (
    <div className="flex size-full flex-col justify-center" style={{ background: style.color, color: style.ink }}>
      <div className={cn("mx-auto w-full", wide ? "max-w-6xl px-16" : "px-7")}>
        <p className={cn("font-mono tracking-[0.3em] uppercase opacity-75", wide ? "text-xl" : "text-xs")}>
          #{row.rank} of {total}
          {mine && " · your crew"}
        </p>
        {roast && (
          <span
            className={cn("animate-recap-stamp mt-4 inline-block rounded-md border-4 px-3 py-1 font-display uppercase", wide ? "text-3xl" : "text-lg")}
            style={{ borderColor: style.ink, animationDelay: "500ms" }}
          >
            Last place
          </span>
        )}
        <h1 className={cn("font-display animate-badge-pop mt-4 uppercase", wide ? "text-9xl" : "text-6xl")}>{row.team.name}</h1>
        <p className={cn("mt-6 font-mono font-semibold", wide ? "text-4xl" : "text-2xl")}>
          {row.xp.toLocaleString()} XP · {row.done} {row.done === 1 ? "quest" : "quests"}
        </p>
        <p className={cn("mt-4 opacity-80", wide ? "text-2xl" : "text-base")}>{members.join(" · ")}</p>
        {roast ? (
          <p
            className={cn("animate-in fade-in slide-in-from-bottom-4 fill-mode-both mt-8 max-w-4xl font-hand delay-1000 duration-700", wide ? "text-5xl leading-tight" : "text-2xl")}
          >
            {roast}
          </p>
        ) : (
          row.done === 0 && <p className={cn("mt-6 font-hand", wide ? "text-4xl" : "text-2xl")}>the side quest of next time.</p>
        )}
      </div>
    </div>
  )
}

function PhotoSlide({
  wide,
  completion,
  teamName,
  by,
  at,
  n,
  of,
}: {
  wide?: boolean
  completion: Completion
  teamName: string
  by?: string
  at: number | null
  n: number
  of: number
}) {
  const photo = usePhoto(completion.id)
  const quest = questById(completion.quest_id)
  const style = teamStyle(completion.team)
  const tilt = (n % 2 ? -1 : 1) * (2 + (n % 3))
  const minute = at === null ? null : `${Math.floor(at / 60000)}:${String(Math.floor((at % 60000) / 1000)).padStart(2, "0")}`

  return (
    <div className="relative size-full overflow-hidden">
      {/* The same photo, blurred, fills the screen behind the polaroid. */}
      {photo && <img src={photo} alt="" aria-hidden className="absolute inset-0 size-full scale-110 object-cover opacity-40 blur-2xl" />}
      <div className="absolute inset-0" style={{ background: `linear-gradient(160deg, ${style.color}55, #171719ee 70%)` }} />
      <div className={cn("relative flex size-full items-center", wide ? "mx-auto max-w-7xl gap-16 px-16" : "flex-col justify-center gap-6 px-6 pt-10")}>
        <figure
          className={cn("animate-recap-drop shrink-0 bg-white p-3 pb-4 text-ink shadow-2xl", wide ? "w-[min(52vh,34rem)]" : "w-[78vw] max-w-sm")}
          style={{ "--tilt": `${tilt}deg` } as React.CSSProperties}
        >
          <div className="aspect-square overflow-hidden bg-muted">
            {photo ? (
              <img src={photo} alt={quest?.title ?? ""} className="animate-recap-zoom size-full object-cover" />
            ) : (
              <MemoryImage mode={quest?.mode ?? "wildcard"} className="animate-pulse" />
            )}
          </div>
          {completion.caption && <figcaption className={cn("mt-3 font-hand", wide ? "text-2xl" : "text-lg")}>{completion.caption}</figcaption>}
        </figure>
        <div className={cn("animate-in fade-in slide-in-from-bottom-6 fill-mode-both delay-300 duration-700", !wide && "w-full")}>
          <span
            className={cn("inline-block rounded-full px-3 py-1 font-semibold", wide ? "text-lg" : "text-xs")}
            style={{ background: style.color, color: style.ink }}
          >
            {teamName} · {n}/{of}
          </span>
          <h2 className={cn("font-display mt-4 uppercase", wide ? "text-7xl" : "text-3xl")}>{quest?.title}</h2>
          <p className={cn("mt-4 font-mono text-paper/80", wide ? "text-2xl" : "text-sm")}>
            +{quest?.xp ?? 0} XP{quest && !quest.flash ? ` · ${LEVEL[quest.difficulty]}` : " · flash"}
            {by && ` · by ${by}`}
            {minute && ` · ${minute} in`}
          </p>
          {completion.ai_reason && (
            <p className={cn("mt-5 flex items-start gap-2 text-lime", wide ? "text-2xl" : "text-sm")}>
              <ScanEyeIcon className={cn("mt-1 shrink-0", wide ? "size-6" : "size-4")} />
              <span>Referee: “{completion.ai_reason}”</span>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

type Blooper = Awaited<ReturnType<typeof loadBloopers>>[number]

/** Comic relief before the winner: every photo the referee turned down, stamped, with its roast. */
function Bloopers({ wide, bloopers, teams }: { wide?: boolean; bloopers: Blooper[]; teams: Live["teams"] }) {
  const shown = bloopers.slice(0, wide ? 10 : 6)
  const [seed] = useState(() => Math.floor(Math.random() * 1e9))
  const tagline = useMemo(() => TAGLINES[seed % TAGLINES.length](bloopers.length), [seed, bloopers.length])
  // Hall of shame: the crew the referee turned down most, if anyone earned it twice.
  const shame = useMemo(() => {
    const counts = new Map<number, number>()
    for (const b of bloopers) counts.set(b.team, (counts.get(b.team) ?? 0) + 1)
    const [team, n] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? [0, 0]
    return n >= 2 ? { name: teams.find((t) => t.idx === team)?.name ?? teamStyle(team).name, n } : null
  }, [bloopers, teams])
  const tilts = useMemo(() => {
    const rand = rng(seed)
    return shown.map(() => Math.round((rand() - 0.5) * 16))
  }, [shown, seed])
  return (
    <div className="size-full overflow-y-auto" style={{ background: "repeating-linear-gradient(135deg, #1c1c1f 0 22px, #202024 22px 44px)" }}>
      <div className={cn("mx-auto", wide ? "max-w-7xl px-16 pt-24 pb-16" : "px-5 pt-16 pb-10")}>
        <p className={cn("font-mono tracking-[0.3em] text-coral uppercase", wide ? "text-lg" : "text-xs")}>Before we crown a winner…</p>
        <h1 className={cn("font-display mt-3 uppercase", wide ? "text-8xl" : "text-5xl")}>
          The blooper reel<span className="text-coral">.</span>
        </h1>
        <p className={cn("mt-3 font-hand text-paper/80", wide ? "text-3xl" : "text-xl")}>{tagline}</p>
        {shame && (
          <p
            className={cn("animate-in fade-in zoom-in-95 fill-mode-both mt-5 inline-flex items-center gap-2 rounded-full bg-coral px-4 py-1.5 font-semibold text-white delay-700 duration-500", wide ? "text-xl" : "text-sm")}
          >
            🏆 Hall of Shame: {shame.name}, rejected {shame.n} times
          </p>
        )}
        <div className={cn("mt-10 grid", wide ? "grid-cols-5 gap-8" : "grid-cols-2 gap-5")}>
          {shown.map((b, i) => {
            const style = teamStyle(b.team)
            return (
              <figure
                key={b.id}
                className="animate-recap-drop relative bg-white p-2 pb-3 text-ink shadow-2xl"
                style={{ "--tilt": `${tilts[i]}deg`, animationDelay: `${300 + i * 450}ms` } as React.CSSProperties}
              >
                <div className="relative aspect-square overflow-hidden bg-muted">
                  <img src={b.photo} alt={questById(b.quest_id)?.title ?? ""} className="size-full object-cover" />
                  <span
                    className="absolute top-1.5 left-1.5 max-w-[85%] truncate rounded-full px-1.5 py-0.5 text-[9px] font-semibold"
                    style={{ background: style.color, color: style.ink }}
                  >
                    {teams.find((t) => t.idx === b.team)?.name ?? style.name}
                  </span>
                  <span
                    className={cn(
                      "animate-recap-stamp absolute inset-0 m-auto h-fit w-fit rounded-md border-4 border-coral px-2 py-0.5 font-display tracking-wide text-coral uppercase",
                      wide ? "text-2xl" : "text-lg",
                    )}
                    style={{ animationDelay: `${700 + i * 450}ms`, background: "rgba(255,255,255,0.72)" }}
                  >
                    {STAMPS[(i + seed) % STAMPS.length]}
                  </span>
                </div>
                <figcaption className={cn("mt-2 px-0.5", wide ? "text-sm" : "text-[11px]")}>
                  <span className="line-clamp-1 font-semibold">{questById(b.quest_id)?.title}</span>
                  {b.reason && <span className="mt-0.5 line-clamp-3 block font-hand text-[1.1em] text-ink/75">“{b.reason}”</span>}
                </figcaption>
              </figure>
            )
          })}
        </div>
        {bloopers.length > shown.length && (
          <p className={cn("mt-8 text-paper/60", wide ? "text-xl" : "text-sm")}>
            …and {bloopers.length - shown.length} more the referee has asked us never to speak of.
          </p>
        )}
      </div>
    </div>
  )
}

const STAMPS = ["Rejected", "Nope", "Denied", "Nice try", "Absolutely not", "Objection", "Not today", "Who approved this?"]

const TAGLINES: ((n: number) => string)[] = [
  (n) => `${n} ${n === 1 ? "photo" : "photos"} the referee said absolutely not to.`,
  (n) => `${n} ${n === 1 ? "attempt" : "attempts"} at fooling the referee. ${n === 1 ? "It" : "None of them"} worked.`,
  (n) => `Presenting ${n} ${n === 1 ? "masterpiece" : "masterpieces"} of creative interpretation.`,
  (n) => `The referee saw ${n} ${n === 1 ? "thing" : "things"} today that cannot be unseen.`,
]

const seedOf = (s: string) => [...s].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261) >>> 0

/** A roast for the last-place crew, written from how their round actually went. Jokes about the round, never the people. */
function roastFor(row: TeamScore, winner: TeamScore, rejections: number, seed: number) {
  const gap = winner.xp - row.xp
  // Stat-specific burns land harder, so they win when they apply.
  const specific: string[] = []
  const generic: string[] = []
  if (row.done === 0) {
    specific.push(
      "Fifteen minutes. Zero quests. A bold commitment to the bit.",
      "They didn't lose the game. They simply chose not to play it.",
      "Zero XP. Their scoreboard is a minimalist art piece.",
    )
  }
  if (rejections > row.done) {
    specific.push(
      `More rejections (${rejections}) than approved photos (${row.done}). The referee would like a word.`,
      `${rejections} rejected photos. The referee is filing a restraining order.`,
    )
  }
  if (row.done > 0) {
    generic.push(
      `Only ${gap.toLocaleString()} XP behind ${winner.team.name}. Only.`,
      "Last place, but first in our hearts. Mostly last place, though.",
      "They came, they saw, they took the scenic route.",
      "Somebody has to make everyone else look good. Thank you for your service.",
      `${row.done} ${row.done === 1 ? "quest" : "quests"} in fifteen minutes. Efficiency was not invited.`,
    )
  }
  const lines = specific.length ? specific : generic
  return lines[seed % lines.length]
}

function Winner({ wide, row }: { wide?: boolean; row: TeamScore }) {
  const style = teamStyle(row.team.idx)
  return (
    <div className="relative grid size-full place-items-center overflow-hidden text-center" style={{ background: `radial-gradient(80% 60% at 50% 45%, ${style.color} 0%, #171719 75%)` }}>
      <Burst wide={wide} />
      <div className="relative px-6">
        <CrownIcon className={cn("animate-crown mx-auto text-lime", wide ? "size-28" : "size-16")} />
        <p className={cn("mt-6 font-mono tracking-[0.3em] text-paper/80 uppercase", wide ? "text-2xl" : "text-xs")}>Crew of the round</p>
        <h1 className={cn("font-display animate-badge-pop mt-4 uppercase", wide ? "text-[9rem]" : "text-6xl")}>{row.team.name}</h1>
        <p className={cn("mt-6 font-mono font-semibold", wide ? "text-4xl" : "text-2xl")}>
          {row.xp.toLocaleString()} XP · {row.done} {row.done === 1 ? "quest" : "quests"}
        </p>
      </div>
    </div>
  )
}

function Wall({
  wide,
  posts,
  teams,
  reactions,
  finale,
}: {
  wide?: boolean
  posts: Completion[]
  teams: Live["teams"]
  reactions: Reaction[]
  finale?: React.ReactNode
}) {
  const [seed] = useState(() => Math.floor(Math.random() * 1e9))
  const tilts = useMemo(() => {
    const rand = rng(seed)
    return posts.map(() => Math.round((rand() - 0.5) * 14))
  }, [posts, seed])
  return (
    <div className="size-full overflow-y-auto">
      <div className={cn("mx-auto", wide ? "max-w-7xl px-16 pt-24 pb-16" : "px-5 pt-16 pb-10")}>
        <div className={cn(wide && "flex items-end justify-between gap-10")}>
          <div>
            <p className={cn("font-mono tracking-[0.3em] text-lime uppercase", wide ? "text-lg" : "text-xs")}>Every quest, every crew</p>
            <h1 className={cn("font-display mt-3 uppercase", wide ? "text-8xl" : "text-5xl")}>
              Today's memories<Sparkle className={cn("ml-2 text-coral", wide ? "mb-10 size-8" : "mb-5 size-5")} />
            </h1>
          </div>
          {finale && <div className={cn(!wide && "mt-6")}>{finale}</div>}
        </div>
        {posts.length ? (
          <div className={cn("mt-10 grid", wide ? "grid-cols-5 gap-6 xl:grid-cols-6" : "grid-cols-2 gap-4")}>
            {posts.map((c, i) => (
              <WallTile key={c.id} completion={c} teamName={teams.find((t) => t.idx === c.team)?.name} tilt={tilts[i]} delay={i * 90} reactions={reactionCounts(reactions, c.id)} />
            ))}
          </div>
        ) : (
          <p className="mt-10 text-paper/70">No photos made it this round. Next time!</p>
        )}
        <p className={cn("mt-12 text-center font-hand text-paper/80", wide ? "text-4xl" : "text-2xl")}>same people. more stories.</p>
      </div>
    </div>
  )
}

function WallTile({
  completion,
  teamName,
  tilt,
  delay,
  reactions,
}: {
  completion: Completion
  teamName?: string
  tilt: number
  delay: number
  reactions: { emoji: string; n: number }[]
}) {
  const photo = usePhoto(completion.id)
  const quest = questById(completion.quest_id)
  const style = teamStyle(completion.team)
  return (
    <figure
      className="animate-recap-drop bg-white p-1.5 pb-2 text-ink shadow-xl"
      style={{ "--tilt": `${tilt}deg`, animationDelay: `${delay}ms` } as React.CSSProperties}
    >
      <div className="relative aspect-square overflow-hidden bg-muted">
        {photo && <img src={photo} alt={quest?.title ?? ""} className="size-full object-cover" />}
        <span className="absolute top-1 left-1 max-w-[85%] truncate rounded-full px-1.5 py-0.5 text-[9px] font-semibold" style={{ background: style.color, color: style.ink }}>
          {teamName ?? style.name}
        </span>
      </div>
      <figcaption className="mt-1 px-0.5 text-[10px] font-semibold">
        <span className="line-clamp-1">{quest?.title}</span>
        {reactions.length > 0 && <ReactionChips counts={reactions} className="mt-1" />}
      </figcaption>
    </figure>
  )
}

/** The room's pick: the photo with the most reactions, big, with its emoji tally. */
function Favorite({
  wide,
  completion,
  teamName,
  by,
  reactions,
}: {
  wide?: boolean
  completion: Completion
  teamName: string
  by?: string
  reactions: Reaction[]
}) {
  const photo = usePhoto(completion.id)
  const quest = questById(completion.quest_id)
  const style = teamStyle(completion.team)
  const counts = reactionCounts(reactions, completion.id)
  const total = counts.reduce((sum, c) => sum + c.n, 0)
  return (
    <div className="relative size-full overflow-hidden" style={{ background: `radial-gradient(90% 70% at 30% 50%, ${style.color}66 0%, #171719 70%)` }}>
      <div className={cn("relative flex size-full items-center", wide ? "mx-auto max-w-7xl gap-16 px-16" : "flex-col justify-center gap-6 px-6 pt-10")}>
        <figure
          className={cn("animate-recap-drop shrink-0 bg-white p-3 pb-4 text-ink shadow-2xl", wide ? "w-[min(52vh,34rem)]" : "w-[72vw] max-w-sm")}
          style={{ "--tilt": "-3deg" } as React.CSSProperties}
        >
          <div className="aspect-square overflow-hidden bg-muted">
            {photo && <img src={photo} alt={quest?.title ?? ""} className="animate-recap-zoom size-full object-cover" />}
          </div>
          {completion.caption && <figcaption className={cn("mt-3 font-hand", wide ? "text-2xl" : "text-lg")}>{completion.caption}</figcaption>}
        </figure>
        <div className={cn("animate-in fade-in slide-in-from-bottom-6 fill-mode-both delay-300 duration-700", !wide && "w-full")}>
          <p className={cn("font-mono tracking-[0.3em] text-lime uppercase", wide ? "text-lg" : "text-xs")}>Crowd favorite</p>
          <h2 className={cn("font-display mt-3 uppercase", wide ? "text-7xl" : "text-4xl")}>{quest?.title}</h2>
          <p className={cn("mt-4 text-paper/80", wide ? "text-2xl" : "text-sm")}>
            <span className="rounded-full px-2.5 py-0.5 font-semibold" style={{ background: style.color, color: style.ink }}>
              {teamName}
            </span>
            {by && <span className="ml-2">by {by}</span>}
          </p>
          <p className={cn("mt-6 font-display tabular-nums", wide ? "text-6xl" : "text-4xl")}>
            {total} {total === 1 ? "reaction" : "reactions"}
          </p>
          <ReactionChips counts={counts} large className="mt-3 text-ink [&>span]:bg-paper" />
        </div>
      </div>
    </div>
  )
}

const BURST = ["text-lime", "text-coral", "text-lavender", "text-paper"]

/** Sparkles flying out from the middle, sized for the room on the projector. */
function Burst({ wide }: { wide?: boolean }) {
  const [seed] = useState(() => Math.floor(Math.random() * 1e9))
  const bits = useMemo(() => {
    const rand = rng(seed)
    const reach = wide ? 520 : 240
    const count = wide ? 44 : 26
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.6
      const dist = reach * (0.45 + rand() * 0.55)
      return {
        style: {
          "--dx": `${Math.cos(angle) * dist}px`,
          "--dy": `${Math.sin(angle) * dist - 40}px`,
          "--s": (0.6 + rand() * 1.1).toFixed(2),
          "--rot": `${Math.round((rand() - 0.5) * 540)}deg`,
          "--delay": `${Math.round(rand() * 400)}ms`,
          "--dur": `${(1.4 + rand() * 0.9).toFixed(2)}s`,
        } as React.CSSProperties,
        size: wide ? ["size-6", "size-8", "size-10"][i % 3] : ["size-4", "size-5", "size-6"][i % 3],
        color: BURST[i % BURST.length],
      }
    })
  }, [seed, wide])
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
      {bits.map((b, i) => (
        <span key={i} className={cn("animate-burst absolute", b.color)} style={b.style}>
          <Sparkle className={b.size} />
        </span>
      ))}
    </div>
  )
}
