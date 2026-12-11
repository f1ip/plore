import { useCallback, useEffect, useRef, useState } from "react"
import {
  ArrowRightIcon,
  BadgeCheckIcon,
  CameraIcon,
  CheckIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  FlameIcon,
  Loader2Icon,
  PlayIcon,
  RotateCcwIcon,
  ScanEyeIcon,
  WifiOffIcon,
  XCircleIcon,
  ZapIcon,
} from "lucide-react"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import { Logo, ModeTile, Scribble, Sparkle } from "@/components/brand"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { Input } from "@/components/ui/input"
import {
  QuestTaken,
  RoundClosed,
  REACTIONS,
  completeQuest,
  reactionCounts,
  toggleReaction,
  joinSession,
  renameTeam,
  roundEndsAt,
  scoreboard,
  smallestTeam,
  undoQuest,
  updatePlayer,
  type Attempt,
  type Completion,
  type ReactionEmoji,
  type TeamScore,
  type Player,
} from "@/live/api"
import { PhotoTile, ReactionChips, Standings, compressPhoto, howItWorks, playerName } from "@/live/parts"
import { EVERYONE_BONUS, FLASH_BONUS, LEVEL, QUESTS, XP_BY_DIFFICULTY, questById, teamStyle, type Quest } from "@/live/quests"
import { Recap } from "@/live/recap"
import { Tip, TipsSwitch, Tour, useTips } from "@/live/tips"
import { formatClock, useLive, useNow, usePhoto } from "@/live/use-live"

type Live = ReturnType<typeof useLive>

const meKey = (code: string) => `plore-live:${code}`

function readMe(code: string | null) {
  if (!code) return null
  try {
    return localStorage.getItem(meKey(code))
  } catch {
    return null
  }
}

function saveMe(code: string, id: string) {
  try {
    localStorage.setItem(meKey(code), id)
  } catch {
    // Private mode: they'll just have to rejoin after a reload.
  }
}

const cleanCode = (raw: string | null) => raw?.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4) || null

export function PlayApp() {
  const [code, setCode] = useState(() => cleanCode(new URLSearchParams(location.search).get("s")))
  const live = useLive(code)
  const [meId, setMeId] = useState(() => readMe(code))
  const me = live.players.find((p) => p.id === meId) ?? null

  // Missed the team shuffle (joined a second too late)? Slot into the smallest crew.
  const healing = useRef(false)
  useEffect(() => {
    if (!me || me.team !== null || !live.teams.length || live.session?.phase === "lobby" || healing.current) return
    healing.current = true
    const team = smallestTeam(live.teams, live.players)
    updatePlayer(me.id, { team })
      .then(live.refresh)
      .finally(() => (healing.current = false))
  }, [me, live.teams, live.players, live.session?.phase, live.refresh])

  if (!code) return <EnterCode onCode={(c) => go(c)} />
  if (!live.loaded) return <Splash />
  if (!live.session) return <EnterCode error={`No session called ${code}. Check the code on the screen.`} onCode={(c) => go(c)} />
  if (!me)
    return (
      <Join
        live={live}
        onJoined={async (p) => {
          saveMe(code, p.id)
          await live.refresh()
          setMeId(p.id)
        }}
      />
    )

  const phase = live.session.phase
  return (
    <>
      {live.offline && (
        <div className="fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-2 bg-ink py-1.5 text-xs text-paper">
          <WifiOffIcon className="size-3.5" /> Reconnecting…
        </div>
      )}
      {phase === "ended" ? (
        <Results live={live} me={me} />
      ) : phase === "playing" && me.team !== null ? (
        <Round live={live} me={me} />
      ) : phase !== "lobby" && me.team !== null ? (
        <TeamReveal live={live} me={me} />
      ) : (
        <Lobby live={live} me={me} />
      )}
    </>
  )

  function go(c: string) {
    history.replaceState(null, "", `?s=${c}`)
    setCode(c)
    setMeId(readMe(c))
  }
}

// ---------- before you're in ----------

function Sunset({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden bg-ink text-paper", className)}>
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background: "radial-gradient(120% 70% at 50% 30%, #ffb36b 0%, #ff684a 24%, #8c3a4f 50%, #2a1a2e 74%, #171719 92%)",
        }}
      />
      <div className="relative">{children}</div>
    </div>
  )
}

function Splash() {
  return (
    <Sunset className="grid min-h-dvh place-items-center">
      <Logo className="animate-pulse text-6xl text-paper" />
    </Sunset>
  )
}

function EnterCode({ onCode, error }: { onCode: (code: string) => void; error?: string }) {
  const [value, setValue] = useState("")
  return (
    <Sunset className="min-h-dvh">
      <div className="flex min-h-dvh flex-col justify-end px-7 pb-safe">
        <Logo className="text-7xl text-paper" />
        <p className="mt-3 text-paper/80">Scan the QR code on the big screen, or type the 4-letter code.</p>
        {error && <p className="mt-3 rounded-xl bg-paper/10 px-3 py-2 text-sm">{error}</p>}
        <form
          className="mt-6 mb-6 flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (value.length === 4) onCode(value)
          }}
        >
          <Input
            aria-label="Session code"
            className="h-14 rounded-xl border-paper/40 bg-paper/10 text-center font-mono text-2xl tracking-[0.5em] text-paper uppercase placeholder:text-paper/40"
            placeholder="XXXX"
            maxLength={4}
            value={value}
            onChange={(e) => setValue(cleanCode(e.target.value) ?? "")}
          />
          <Button type="submit" size="lg" disabled={value.length !== 4} className="h-12 rounded-full bg-paper text-base font-semibold text-ink hover:bg-paper/90">
            Join <ArrowRightIcon data-icon="inline-end" />
          </Button>
        </form>
      </div>
    </Sunset>
  )
}

function Join({ live, onJoined }: { live: Live; onJoined: (p: Player) => Promise<void> }) {
  const session = live.session!
  const [name, setName] = useState("")
  const [busy, setBusy] = useState(false)
  const minutes = Math.round(session.duration_sec / 60)
  const late = session.phase !== "lobby"

  const join = async () => {
    if (!name.trim() || busy) return
    setBusy(true)
    try {
      await onJoined(await joinSession(session.code, name))
    } catch (e) {
      toast.error("Couldn't join", { description: e instanceof Error ? e.message : undefined })
      setBusy(false)
    }
  }

  return (
    <Sunset className="min-h-dvh">
      <div className="flex min-h-dvh flex-col px-7 pb-safe">
        <div className="flex items-center justify-between pt-6 font-mono text-[11px] tracking-widest text-paper/80 uppercase">
          <span>COGS 123 · live demo</span>
          <span>{session.code}</span>
        </div>
        <div className="flex-1 pt-[12dvh]">
          <p className="ml-auto max-w-[11rem] rotate-[-6deg] text-right font-hand text-lg leading-tight text-paper/90">
            same people. more stories.
            <Scribble className="ml-auto text-paper/80" />
          </p>
        </div>
        <Logo className="text-7xl text-paper" />
        <h1 className="mt-4 font-heading text-2xl leading-tight font-bold">
          A {minutes}-minute side quest sprint with friends.
        </h1>
        <p className="mt-2 text-paper/80">
          You'll get dropped into a crew of 3–5, pick quests off a bucket list, and prove each one with a photo. Most XP wins.
        </p>
        {late && <p className="mt-2 text-sm text-lime">Teams are already out. You'll join the smallest crew.</p>}
        <form
          className="mt-6 mb-6 flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            join()
          }}
        >
          <Input
            aria-label="Your first name"
            className="h-12 rounded-xl border-paper/40 bg-paper/10 text-base text-paper placeholder:text-paper/50"
            placeholder="Your first name"
            maxLength={24}
            autoComplete="given-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Button type="submit" size="lg" disabled={!name.trim() || busy} className="h-12 rounded-full bg-paper text-base font-semibold text-ink hover:bg-paper/90">
            {busy ? <Loader2Icon className="animate-spin" /> : <>I'm in <ArrowRightIcon data-icon="inline-end" /></>}
          </Button>
        </form>
      </div>
    </Sunset>
  )
}

// ---------- waiting room: onboarding happens here ----------

function Lobby({ live, me }: { live: Live; me: Player }) {
  const session = live.session!
  const steps = howItWorks(Math.round(session.duration_sec / 60))
  return (
    <div className="mx-auto min-h-dvh max-w-md pb-10">
      <Sunset className="rounded-b-[2rem] px-6 pt-6 pb-8">
        <div className="flex items-center justify-between">
          <Logo className="text-3xl text-paper" />
          <span className="font-mono text-[11px] tracking-widest text-paper/80 uppercase">{session.code}</span>
        </div>
        <h1 className="font-display mt-10 text-5xl uppercase">
          You're in,
          <br />
          {me.name}
          <span className="text-lime">.</span>
        </h1>
        <p className="mt-3 flex items-center gap-2 text-sm text-paper/85">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-lime opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-lime" />
          </span>
          Waiting for the presenter to drop teams
        </p>
      </Sunset>

      <section className="px-6 pt-6">
        <h2 className="font-mono text-[11px] tracking-widest text-muted-foreground uppercase">
          {live.players.length} {live.players.length === 1 ? "person" : "people"} here
        </h2>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {live.players.map((p) => (
            <span
              key={p.id}
              className={cn("animate-badge-pop rounded-full px-3 py-1 text-sm font-medium", p.id === me.id ? "bg-ink text-paper" : "bg-muted")}
            >
              {p.name}
            </span>
          ))}
        </div>
      </section>

      <section className="px-6 pt-8">
        <h2 className="font-display text-3xl uppercase">
          How it works<Sparkle className="mb-3 ml-1 size-3.5 text-coral" />
        </h2>
        <ol className="mt-4 flex flex-col gap-3">
          {steps.map((s, i) => (
            <li key={s.title} className="flex gap-4 rounded-2xl bg-card p-4 shadow-card">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-coral/15 text-coral">
                <s.icon className="size-5" />
              </span>
              <span>
                <span className="block font-heading font-bold">
                  <span className="mr-1.5 font-mono text-xs text-muted-foreground">{i + 1}</span>
                  {s.title}
                </span>
                <span className="text-sm text-muted-foreground">{s.body}</span>
              </span>
            </li>
          ))}
        </ol>
        <TipsSwitch className="mt-6" />
        <p className="mt-6 rotate-[-2deg] text-center font-hand text-lg text-muted-foreground">do it for the story.</p>
      </section>
    </div>
  )
}

// ---------- find your crew ----------

function TeamReveal({ live, me }: { live: Live; me: Player }) {
  const idx = me.team!
  const style = teamStyle(idx)
  const team = live.teams.find((t) => t.idx === idx)
  const crew = live.players.filter((p) => p.team === idx)
  const others = crew.filter((p) => p.id !== me.id)
  const [busy, setBusy] = useState(false)

  const found = async () => {
    setBusy(true)
    navigator.vibrate?.(60)
    try {
      await updatePlayer(me.id, { found: true })
      await live.refresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto min-h-dvh max-w-md">
      <div className={cn("flex flex-col px-6 pt-6 pb-8 transition-colors", me.found ? "min-h-[70dvh]" : "min-h-dvh")} style={{ background: style.color, color: style.ink }}>
        <div className="flex items-center justify-between">
          <Logo className="text-3xl" dotClassName={style.ink === "#ffffff" ? "bg-paper" : undefined} />
          <span className="rounded-full px-3 py-1 font-mono text-[11px] tracking-widest uppercase" style={{ background: style.ink, color: style.color }}>
            Team {style.label}
          </span>
        </div>
        <p className="mt-10 font-mono text-xs tracking-[0.3em] uppercase opacity-80">You're on</p>
        <h1 className="font-display mt-2 text-6xl uppercase">{team?.name ?? style.name}</h1>
        <p className="mt-5 text-lg leading-snug font-medium">
          Hold your phone up and find the other {style.label.toLowerCase()} screens.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {others.length ? (
            others.map((p) => (
              <span key={p.id} className="flex items-center gap-1.5 rounded-full px-4 py-2 text-base font-semibold" style={{ background: style.ink, color: style.color }}>
                {p.found && <CheckIcon className="size-4" strokeWidth={3} />}
                {p.name}
              </span>
            ))
          ) : (
            <span className="text-sm opacity-80">Your crewmates are on their way in.</span>
          )}
        </div>
        <div className="flex-1" />
        {!me.found ? (
          <Button
            size="lg"
            disabled={busy}
            onClick={found}
            className="mt-8 h-14 rounded-full text-lg font-semibold"
            style={{ background: style.ink, color: style.color }}
          >
            We found each other <CheckIcon data-icon="inline-end" strokeWidth={3} />
          </Button>
        ) : (
          <p className="mt-8 flex items-center gap-2 font-semibold">
            <CheckIcon className="size-5" strokeWidth={3} />
            {crew.every((p) => p.found) ? "Whole crew assembled." : `${crew.filter((p) => p.found).length}/${crew.length} checked in`}
          </p>
        )}
      </div>

      {me.found && (
        <div className="px-6 pt-6 pb-10">
          {team && <RenameTeam key={team.name} code={live.session!.code} idx={idx} name={team.name} onSaved={live.refresh} />}
          <h2 className="mt-8 font-mono text-[11px] tracking-widest text-muted-foreground uppercase">Plan your route: today's quests</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {QUESTS.map((q) => (
              <li key={q.id} className="flex items-center gap-3 rounded-xl bg-card p-2.5 shadow-card">
                <ModeTile mode={q.mode} className="size-8 [&_svg]:size-4" />
                <span className="flex-1 text-sm font-medium">{q.title}</span>
                <span className="font-mono text-xs text-muted-foreground">+{q.xp}</span>
              </li>
            ))}
          </ul>
          <p className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2Icon className="size-4 animate-spin" /> Waiting for the go…
          </p>
        </div>
      )}
    </div>
  )
}

function RenameTeam({ code, idx, name, onSaved }: { code: string; idx: number; name: string; onSaved: () => void }) {
  const [draft, setDraft] = useState(name)
  const dirty = draft.trim() && draft.trim() !== name
  const save = async () => {
    if (!dirty) return
    try {
      await renameTeam(code, idx, draft)
      onSaved()
      toast.success("Crew renamed")
    } catch {
      toast.error("Couldn't rename. Try again.")
    }
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
    >
      <label htmlFor="crew-name" className="font-mono text-[11px] tracking-widest text-muted-foreground uppercase">
        Name your crew (optional)
      </label>
      <div className="mt-2 flex gap-2">
        <Input id="crew-name" className="h-11 rounded-xl text-base" maxLength={28} value={draft} onChange={(e) => setDraft(e.target.value)} />
        <Button type="submit" className="h-11 rounded-xl" disabled={!dirty}>
          Save
        </Button>
      </div>
    </form>
  )
}

// ---------- the round ----------

function Round({ live, me }: { live: Live; me: Player }) {
  const session = live.session!
  const idx = me.team!
  const style = teamStyle(idx)
  const team = live.teams.find((t) => t.idx === idx)
  const now = useNow(1000)
  const left = (roundEndsAt(session) ?? now) - now
  const over = left <= 0
  const board = scoreboard(live.teams, live.completions, live.players)
  const mine = board.find((r) => r.team.idx === idx)
  const ours = new Map(live.completions.filter((c) => c.team === idx).map((c) => [c.quest_id, c]))
  const flashes = (session.flash ?? [])
    .map((f) => questById(f.id))
    .filter((q): q is Quest => !!q)
    .reverse()
  const [openId, setOpenId] = useState<string | null>(null)
  const [tourOpen, setTourOpen] = useState(false)
  const dismissTip = useTips((s) => s.dismiss)
  const [pop, setPop] = useState<{ xp: number; note: string | null; key: number } | null>(null)
  const clearPop = useCallback(() => setPop(null), [setPop])
  const showPop = useCallback((xp: number, note: string | null) => setPop({ xp, note, key: Date.now() }), [setPop])
  const alert = useFlashAlert(session.flash ?? [])
  useVerdicts(live, me, showPop)
  useReactionToasts(live, me)

  const rejected = latestRejections(live.attempts, idx)
  const all = [...flashes, ...QUESTS]
  const open = all.filter((q) => !ours.has(q.id))
  const waiting = all.filter((q) => ours.get(q.id)?.ai_status === "pending")
  const done = all.filter((q) => ours.has(q.id) && ours.get(q.id)!.ai_status !== "pending")

  // One contextual tip at a time, most urgent first.
  const tipsOn = useTips((s) => s.enabled)
  const seenTips = useTips((s) => s.seen)
  const tip = !tipsOn
    ? undefined
    : [
        { id: "time", when: left < 3 * 60_000 && !over, body: "Under 3 minutes left. Send what you have, then head back to the room." },
        { id: "flash", when: flashes.length > 0, body: `The lime card is a flash quest. The first crew to get it approved earns +${FLASH_BONUS} XP on top.` },
        { id: "rejected", when: rejected.size > 0, body: "The referee said no to one. The reason is right on the quest: fix it, retake and send again. No penalty." },
        { id: "waiting", when: waiting.length > 0, body: "The referee is checking your photo. Don't wait around: start the next quest, and the XP lands when it's approved." },
        {
          id: "tour-offer",
          when: true,
          body: (
            <>
              New to this? Take the 30-second tour of how quests, photos and the referee work.
              <Button
                size="sm"
                className="mt-2 flex rounded-full"
                onClick={() => {
                  dismissTip("tour-offer")
                  setTourOpen(true)
                }}
              >
                Show me
              </Button>
            </>
          ),
        },
        {
          id: "react",
          when: live.completions.some((c) => c.team !== idx && c.ai_status !== "pending"),
          body: "Another crew just landed a photo. Tap it in the live feed to react 🔥: the crowd favorite gets its own slide in the recap.",
        },
        { id: "pick", when: ours.size === 0, body: "Tap a quest to see what counts. Pick ones nearby, since the clock is short. Bigger quests are worth more XP." },
      ].find((t) => t.when && !seenTips.includes(t.id))

  return (
    <div className="mx-auto min-h-dvh max-w-md pb-12">
      <header className="sticky top-0 z-20 flex items-center gap-3 px-5 pt-4 pb-3 shadow-sm" style={{ background: style.color, color: style.ink }}>
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[10px] tracking-widest uppercase opacity-75">Team {style.label}</p>
          <p className="truncate font-heading text-lg leading-tight font-bold">{team?.name ?? style.name}</p>
        </div>
        <button
          aria-label="How to play"
          onClick={() => setTourOpen(true)}
          className="grid size-9 place-items-center rounded-full border-2 font-heading text-base font-bold"
          style={{ borderColor: style.ink }}
        >
          ?
        </button>
        <div className={cn("rounded-xl px-3 py-1.5 font-mono text-2xl font-semibold tabular-nums", left < 60_000 && !over && "animate-pulse")} style={{ background: style.ink, color: style.color }}>
          {formatClock(left)}
        </div>
      </header>

      <section className="px-5 pt-4">
        <div className="rounded-3xl bg-ink p-4 text-paper shadow-card">
          <div className="grid grid-cols-3 divide-x divide-paper/15 text-center">
            <Stat label="Crew XP" value={(mine?.xp ?? 0).toLocaleString()} />
            <Stat label="Rank" value={mine ? `#${mine.rank}/${board.length}` : "–"} />
            <Stat label="Quests" value={`${mine?.done ?? 0}`} />
          </div>
          {mine && <CatchUp board={board} mine={mine} />}
          {mine && mine.size > 1 && (
            <div className="mt-3">
              <div className="flex items-center justify-between text-xs text-paper/80">
                <span>
                  Everyone's in: {mine.contributors}/{mine.size} crewmates have a quest
                </span>
                <span className="font-mono text-lime">{mine.contributors === mine.size ? `+${EVERYONE_BONUS} ✓` : `+${EVERYONE_BONUS}`}</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper/15">
                <div className="h-full rounded-full bg-lime transition-[width] duration-700" style={{ width: `${(mine.contributors / mine.size) * 100}%` }} />
              </div>
            </div>
          )}
          <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto">
            {board.map((r) => (
              <span
                key={r.team.idx}
                className={cn("flex shrink-0 items-center gap-1.5 rounded-full bg-paper/10 px-2.5 py-1 text-xs", r.team.idx === idx && "bg-paper/25")}
              >
                <span className="size-2 rounded-full" style={{ background: teamStyle(r.team.idx).color }} />
                <span className="max-w-24 truncate">{r.team.name}</span>
                <span className="font-mono">{r.xp}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      <LiveFeed live={live} me={me} className="mt-5" title="Live from every crew" />

      <div className="mt-5 flex flex-col gap-3 px-5">
        {tip && (
          <Tip key={tip.id} id={tip.id}>
            {tip.body}
          </Tip>
        )}
        {open.map((q) => (
          <QuestRow key={q.id} q={q} rejected={rejected.get(q.id)} onOpen={() => setOpenId(q.id)} />
        ))}
        {waiting.length > 0 && (
          <>
            <h2 className="mt-4 font-mono text-[11px] tracking-widest text-muted-foreground uppercase">With the referee</h2>
            <div className="grid grid-cols-2 gap-3">
              {waiting.map((q) => (
                <button key={q.id} onClick={() => setOpenId(q.id)} className="text-left">
                  <PhotoTile completion={ours.get(q.id)!} by={playerName(live.players, ours.get(q.id)!.player_id)} />
                </button>
              ))}
            </div>
          </>
        )}
        {done.length > 0 && (
          <>
            <h2 className="mt-4 font-mono text-[11px] tracking-widest text-muted-foreground uppercase">Your crew posted</h2>
            <div className="grid grid-cols-2 gap-3">
              {done.map((q) => (
                <button key={q.id} onClick={() => setOpenId(q.id)} className="text-left">
                  <PhotoTile completion={ours.get(q.id)!} by={playerName(live.players, ours.get(q.id)!.player_id)} />
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <QuestDrawer
        quest={openId ? questById(openId) ?? null : null}
        completion={openId ? ours.get(openId) ?? null : null}
        rejected={openId ? rejected.get(openId) ?? null : null}
        live={live}
        me={me}
        over={over}
        onClose={() => setOpenId(null)}
      />

      <Tour open={tourOpen} onOpenChange={setTourOpen} />

      {pop && <XpPop key={pop.key} xp={pop.xp} note={pop.note} onDone={clearPop} />}

      {alert.quest && !over && (
        <FlashAlert
          quest={alert.quest}
          onClose={() => {
            alert.dismiss()
            setOpenId(alert.quest!.id)
          }}
        />
      )}

      {over && <TimeUp board={board} idx={idx} />}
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

/** What the photo needs, as a checklist players can tick before sending. Last round's #1 complaint was unclear requirements. */
function PhotoChecklist({ quest, crewColor }: { quest: Quest; crewColor: ReturnType<typeof teamStyle> | null }) {
  const items = [...quest.needs, "A real photo (not a screen or screenshot)"]
  const [ticked, setTicked] = useState<number[]>([])
  return (
    <div className="w-full rounded-2xl bg-muted p-3">
      <p className="flex items-center gap-1.5 font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
        <ScanEyeIcon className="size-3.5" /> Your photo needs
        <span className="ml-auto rounded-full bg-background px-2 py-0.5 normal-case">{quest.flash ? "flash" : quest.solo ? "solo" : "together"}</span>
      </p>
      {crewColor && (
        <p className="mt-2 flex items-center gap-2 text-sm">
          Your crew color:
          <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ background: crewColor.color, color: crewColor.ink }}>
            {crewColor.label}
          </span>
        </p>
      )}
      <ul className="mt-2 flex flex-col gap-1.5">
        {items.map((item, i) => {
          const on = ticked.includes(i)
          return (
            <li key={item}>
              <button
                type="button"
                onClick={() => setTicked(on ? ticked.filter((x) => x !== i) : [...ticked, i])}
                className="flex w-full items-center gap-2.5 text-left text-sm"
              >
                <span className={cn("grid size-5 shrink-0 place-items-center rounded-md border-2", on ? "border-coral bg-coral text-white" : "border-foreground/25")}>
                  {on && <CheckIcon className="size-3.5" strokeWidth={3} />}
                </span>
                <span className={cn(on && "text-muted-foreground line-through")}>{item}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Keeps trailing crews in it: how far to the crew above, in quests rather than just points. */
function CatchUp({ board, mine }: { board: TeamScore[]; mine: TeamScore }) {
  const above = [...board].reverse().find((r) => r.xp > mine.xp)
  if (!above) {
    const next = board.find((r) => r.team.idx !== mine.team.idx)
    if (!mine.xp) return null
    return <p className="mt-3 text-xs text-paper/80">{next && mine.xp > next.xp ? `Leading by ${(mine.xp - next.xp).toLocaleString()} XP. Keep going.` : "Tied at the top. One more quest settles it."}</p>
  }
  const gap = above.xp - mine.xp
  const fix = gap <= XP_BY_DIFFICULTY[1] ? "One Easy quest closes it." : gap <= XP_BY_DIFFICULTY[2] ? "One Medium quest closes it." : gap <= XP_BY_DIFFICULTY[3] ? "One Hard quest closes it." : "A couple of quests close it."
  return (
    <p className="mt-3 text-xs text-paper/80">
      {gap.toLocaleString()} XP behind {above.team.name}. <span className="text-lime">{fix}</span>
    </p>
  )
}

function QuestRow({ q, rejected, onOpen }: { q: Quest; rejected?: string; onOpen: () => void }) {
  return (
    <button
      onClick={onOpen}
      className={cn(
        "flex w-full items-center gap-3 rounded-2xl bg-card p-3 text-left shadow-card transition-transform active:scale-[0.98]",
        q.flash && "bg-lime text-ink ring-2 ring-ink",
      )}
    >
      {q.flash ? (
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-ink text-lime">
          <ZapIcon className="size-5" />
        </span>
      ) : (
        <ModeTile mode={q.mode} />
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-sm leading-snug font-semibold">{q.title}</span>
        <span className={cn("mt-0.5 flex items-center gap-1.5 text-xs", q.flash ? "text-ink/70" : "text-muted-foreground")}>
          <span className="font-mono">+{q.xp} XP</span>
          {q.flash && <span>· flash · first crew +{FLASH_BONUS}</span>}
          {!q.flash && <span className={cn(q.difficulty === 3 && "text-coral")}>· {LEVEL[q.difficulty]}</span>}
          {!q.flash && <span>· {q.solo ? "solo" : "together"}</span>}
        </span>
        {rejected && (
          <span className="mt-1 flex items-start gap-1 text-xs text-coral">
            <XCircleIcon className="mt-px size-3.5 shrink-0" />
            <span className="line-clamp-2">Referee: {rejected}</span>
          </span>
        )}
      </span>
      <span className="grid size-8 place-items-center rounded-full bg-coral text-white">
        {rejected ? <RotateCcwIcon className="size-4" /> : <CameraIcon className="size-4" />}
      </span>
    </button>
  )
}

function QuestDrawer({
  quest,
  completion,
  rejected,
  live,
  me,
  over,
  onClose,
}: {
  quest: Quest | null
  completion: Completion | null
  rejected: string | null
  live: Live
  me: Player
  over: boolean
  onClose: () => void
}) {
  return (
    <Drawer open={!!quest} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent className="mx-auto max-w-md">
        {quest && (
          <QuestBody key={quest.id + (completion?.id ?? "")} quest={quest} completion={completion} rejected={rejected} live={live} me={me} over={over} onClose={onClose} />
        )}
      </DrawerContent>
    </Drawer>
  )
}

function QuestBody({
  quest,
  completion,
  rejected,
  live,
  me,
  over,
  onClose,
}: {
  quest: Quest
  completion: Completion | null
  rejected: string | null
  live: Live
  me: Player
  over: boolean
  onClose: () => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [photo, setPhoto] = useState<string | null>(null)
  const [caption, setCaption] = useState("")
  const [busy, setBusy] = useState(false)
  const pending = completion?.ai_status === "pending"
  const crewColor = teamStyle(me.team!)
  const posted = usePhoto(completion?.id ?? null)

  const pick = async (file: File | undefined) => {
    if (!file) return
    try {
      setPhoto(await compressPhoto(file))
    } catch {
      toast.error("Couldn't read that photo. Try again.")
    }
  }

  const post = async () => {
    if (!photo || busy) return
    setBusy(true)
    try {
      await completeQuest({ code: live.session!.code, team: me.team!, questId: quest.id, playerId: me.id, caption, photo })
      navigator.vibrate?.(40)
      onClose()
      toast("Sent to the referee", { description: `+${quest.xp} XP lands as soon as it's approved.` })
      live.refresh()
    } catch (e) {
      if (e instanceof QuestTaken) {
        toast("Your crew already posted this one")
        onClose()
        live.refresh()
      } else if (e instanceof RoundClosed) {
        toast.error("Time's up. That one didn't make it.")
        onClose()
      } else {
        toast.error("Upload failed. Check your signal and try again.")
      }
      setBusy(false)
    }
  }

  const undo = async () => {
    if (!completion) return
    setBusy(true)
    try {
      await undoQuest(completion.id)
      onClose()
      live.refresh()
    } catch {
      toast.error("Couldn't undo that.")
      setBusy(false)
    }
  }

  return (
    <>
      {/* Everything above the buttons scrolls, so Send stays reachable on short phones. */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <DrawerHeader className="items-start gap-3 group-data-[vaul-drawer-direction=bottom]/drawer-content:text-left">
        <div className="flex w-full items-start gap-3">
          {quest.flash ? (
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-lime text-ink">
              <ZapIcon className="size-6" />
            </span>
          ) : (
            <ModeTile mode={quest.mode} className="size-12" />
          )}
          <div className="flex-1">
            <DrawerTitle className="font-heading text-xl leading-tight font-bold">{quest.title}</DrawerTitle>
            <DrawerDescription className="mt-1">{quest.detail}</DrawerDescription>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge className="bg-coral font-mono text-white">+{quest.xp} XP</Badge>
          {quest.flash && <Badge className="bg-ink font-mono text-lime">First crew +{FLASH_BONUS}</Badge>}
          <Badge variant="outline">
            {Array.from({ length: quest.difficulty }, (_, i) => <FlameIcon key={i} className="text-coral" />)}
            {LEVEL[quest.difficulty]}
          </Badge>
        </div>
        {!completion && <PhotoChecklist quest={quest} crewColor={quest.id === "crewcolor" ? crewColor : null} />}
      </DrawerHeader>

      <div className="px-4">
        {!completion && (
          <Tip id="checklist" className="mb-3">
            Tick through the checklist before you send. Blurry is fine and the camera roll works (use your timer!), but photos of screens get rejected.
          </Tip>
        )}
        {!completion && rejected && (
          <div role="alert" className="mb-3 flex gap-3 rounded-2xl bg-coral/12 p-3 text-sm">
            <XCircleIcon className="mt-0.5 size-5 shrink-0 text-coral" />
            <span>
              <span className="block font-semibold">The referee didn't count your last photo</span>
              {rejected}
            </span>
          </div>
        )}
        {completion ? (
          <div className="mx-auto max-w-64 rotate-[-2deg]">
            <figure className="rounded-md bg-white p-2 pb-3 text-ink shadow-card">
              <div className="relative aspect-square overflow-hidden rounded-sm bg-muted">
                {posted && <img src={posted} alt={quest.title} className="size-full object-cover" />}
                {pending && <RefereeScan />}
              </div>
              {completion.caption && <figcaption className="mt-2 font-hand text-base">{completion.caption}</figcaption>}
            </figure>
            <p className="mt-3 text-center text-sm text-muted-foreground">
              Posted by {completion.player_id === me.id ? "you" : playerName(live.players, completion.player_id) ?? "your crew"}
            </p>
            {pending && (
              <p className="mt-1 text-center text-sm font-medium">Waiting on the referee. The XP lands once it's approved.</p>
            )}
            {completion.ai_reason && (
              <p className="mt-1 flex items-center justify-center gap-1.5 text-center text-sm">
                <BadgeCheckIcon className="size-4 shrink-0 text-coral" /> {completion.ai_reason}
              </p>
            )}
          </div>
        ) : photo ? (
          <div className="flex flex-col gap-3">
            <div className="relative mx-auto aspect-square w-full max-w-52 overflow-hidden rounded-xl bg-muted">
              <img src={photo} alt="Your photo" className="size-full object-cover" />
            </div>
            <Input
              aria-label="Caption"
              className="h-11 rounded-xl text-base"
              placeholder="Caption (optional)"
              maxLength={140}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
            />
          </div>
        ) : null}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            pick(e.target.files?.[0])
            e.target.value = ""
          }}
        />
      </div>
      </div>

      <DrawerFooter className="border-t bg-popover">
        {completion ? (
          completion.player_id === me.id && !over ? (
            <Button variant="ghost" className="h-11 rounded-full text-muted-foreground" disabled={busy} onClick={undo}>
              <RotateCcwIcon data-icon="inline-start" /> {pending ? "Take it back" : "Undo (posted by mistake)"}
            </Button>
          ) : null
        ) : over ? (
          <Button size="lg" disabled className="h-12 rounded-full text-base">
            Round's over
          </Button>
        ) : photo ? (
          <div className="flex gap-2">
            <Button variant="outline" size="lg" className="h-12 rounded-full" disabled={busy} onClick={() => fileRef.current?.click()}>
              Retake
            </Button>
            <Button size="lg" className="h-12 flex-1 rounded-full text-base font-semibold" disabled={busy} onClick={post}>
              {busy ? <Loader2Icon className="animate-spin" /> : <>Send to referee · +{quest.xp} XP</>}
            </Button>
          </div>
        ) : (
          <Button size="lg" className="h-12 rounded-full text-base font-semibold" onClick={() => fileRef.current?.click()}>
            <CameraIcon data-icon="inline-start" /> Take or choose a photo
          </Button>
        )}
      </DrawerFooter>
    </>
  )
}

function XpPop({ xp, note, onDone }: { xp: number; note: string | null; onDone: () => void }) {
  useEffect(() => {
    const id = setTimeout(onDone, note ? 2600 : 1400)
    return () => clearTimeout(id)
  }, [onDone, note])
  return (
    <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center bg-ink/40">
      <div className="animate-badge-pop rounded-3xl bg-coral px-8 py-6 text-center text-white shadow-2xl">
        <Sparkle className="size-8 text-lime" />
        <p className="font-display text-6xl">+{xp}</p>
        <p className="font-mono text-xs tracking-widest uppercase">XP for the crew</p>
        {note && (
          <p className="mt-3 flex max-w-60 items-start gap-1.5 text-left text-sm">
            <BadgeCheckIcon className="mt-0.5 size-4 shrink-0" /> {note}
          </p>
        )}
      </div>
    </div>
  )
}

/** Pops a full-screen alert once per flash quest dropped after you loaded the page. */
function useFlashAlert(flash: { id: string }[]) {
  const seen = useRef<Set<string> | null>(null)
  const [current, setCurrent] = useState<string | null>(null)
  useEffect(() => {
    if (!seen.current) {
      seen.current = new Set(flash.map((f) => f.id))
      return
    }
    for (const f of flash) {
      if (seen.current.has(f.id)) continue
      seen.current.add(f.id)
      setCurrent(f.id)
      navigator.vibrate?.([200, 100, 200])
    }
  }, [flash])
  return { quest: current ? questById(current) ?? null : null, dismiss: () => setCurrent(null) }
}

function FlashAlert({ quest, onClose }: { quest: Quest; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-lime px-7 pt-[14dvh] pb-safe text-ink">
      <p className="flex items-center gap-2 font-mono text-sm tracking-[0.3em] uppercase">
        <ZapIcon className="size-5" /> Flash quest
      </p>
      <h2 className="font-display animate-badge-pop mt-6 text-5xl uppercase">{quest.title}</h2>
      <p className="mt-4 text-lg">{quest.detail}</p>
      <p className="mt-6 font-mono text-lg font-semibold">
        +{quest.xp} XP · first crew to post gets +{FLASH_BONUS}
      </p>
      <div className="flex-1" />
      <Button size="lg" onClick={onClose} className="mb-4 h-14 rounded-full bg-ink text-lg font-semibold text-lime hover:bg-ink/90">
        Go go go <ArrowRightIcon data-icon="inline-end" />
      </Button>
    </div>
  )
}

/** The referee's newest "no" per quest for one crew, while that quest is open again. */
function latestRejections(attempts: Attempt[], team: number) {
  const last = new Map<string, Attempt>()
  for (const a of attempts) if (a.team === team) last.set(a.quest_id, a)
  const out = new Map<string, string>()
  for (const [quest, a] of last) if (!a.approved) out.set(quest, a.reason ?? "That photo didn't show the quest.")
  return out
}

/** Referee verdicts as they land: your own pass pops the XP, the crew hears about the rest. */
function useVerdicts(live: Live, me: Player, onMine: (xp: number, note: string | null) => void) {
  const seen = useRef<Set<string> | null>(null)
  useEffect(() => {
    if (!seen.current) {
      seen.current = new Set(live.attempts.map((a) => a.id))
      return
    }
    for (const a of live.attempts) {
      if (seen.current.has(a.id)) continue
      seen.current.add(a.id)
      const quest = questById(a.quest_id)
      if (!quest) continue
      if (a.team === me.team) {
        if (!a.approved) {
          navigator.vibrate?.(200)
          toast.error(`Referee said no to "${quest.title}"`, { description: a.reason ?? "Retake it and try again.", duration: 8000 })
        } else if (a.player_id === me.id) {
          navigator.vibrate?.([40, 60, 40])
          onMine(quest.xp, a.reason)
        } else {
          toast.success(`${playerName(live.players, a.player_id) ?? "Your crew"}'s "${quest.title}" passed`, {
            description: `+${quest.xp} XP for the crew`,
          })
        }
      } else if (a.approved) {
        const name = live.teams.find((t) => t.idx === a.team)?.name ?? teamStyle(a.team).name
        toast(`${name} just finished "${quest.title}"`)
      }
    }
  }, [live.attempts, live.players, live.teams, me.id, me.team, onMine])
}

function RefereeScan() {
  return (
    <div className="absolute inset-0 grid place-items-center bg-ink/55 text-paper">
      <span aria-hidden className="animate-referee-scan absolute inset-x-0 h-0.5 bg-lime shadow-[0_0_14px_3px_rgba(229,255,101,0.7)]" />
      <span className="flex flex-col items-center gap-2 font-mono text-xs tracking-widest uppercase">
        <ScanEyeIcon className="size-7 text-lime" />
        Referee checking…
      </span>
    </div>
  )
}

/** Every crew's approved photos, newest first. Tap one to see it big and react. */
function LiveFeed({ live, me, className, title }: { live: Live; me: Player; className?: string; title: string }) {
  const [openId, setOpenId] = useState<string | null>(null)
  const posts = live.completions.filter((c) => c.ai_status !== "pending").reverse().slice(0, 20)
  if (!posts.length) return null
  const open = posts.find((c) => c.id === openId) ?? null
  return (
    <section className={className}>
      <h2 className="px-5 font-mono text-[11px] tracking-widest text-muted-foreground uppercase">{title}</h2>
      <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto px-5 pb-2">
        {posts.map((c) => (
          <button key={c.id} onClick={() => setOpenId(c.id)} className="w-32 shrink-0 text-left">
            <PhotoTile
              completion={c}
              teamName={live.teams.find((t) => t.idx === c.team)?.name}
              reactions={reactionCounts(live.reactions, c.id)}
            />
          </button>
        ))}
      </div>
      <Drawer open={!!open} onOpenChange={(o) => !o && setOpenId(null)}>
        <DrawerContent className="mx-auto max-w-md">
          {open && <PhotoViewer key={open.id} completion={open} live={live} me={me} />}
        </DrawerContent>
      </Drawer>
    </section>
  )
}

function PhotoViewer({ completion, live, me }: { completion: Completion; live: Live; me: Player }) {
  const photo = usePhoto(completion.id)
  const quest = questById(completion.quest_id)
  const style = teamStyle(completion.team)
  const crew = live.teams.find((t) => t.idx === completion.team)?.name ?? style.name
  const mine = completion.player_id === me.id
  const [busy, setBusy] = useState<ReactionEmoji | null>(null)
  const counts = reactionCounts(live.reactions, completion.id)
  const reacted = (emoji: ReactionEmoji) => live.reactions.some((r) => r.completion_id === completion.id && r.player_id === me.id && r.emoji === emoji)

  const react = async (emoji: ReactionEmoji) => {
    if (busy || mine) return
    setBusy(emoji)
    navigator.vibrate?.(20)
    try {
      await toggleReaction(live.session!.code, completion.id, me.id, emoji, !reacted(emoji))
      await live.refresh()
    } catch {
      toast.error("Couldn't send that reaction")
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="flex min-h-0 flex-col overflow-y-auto">
      <DrawerHeader className="items-start gap-1 group-data-[vaul-drawer-direction=bottom]/drawer-content:text-left">
        <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ background: style.color, color: style.ink }}>
          {crew}
        </span>
        <DrawerTitle className="font-heading text-xl leading-tight font-bold">{quest?.title}</DrawerTitle>
        <DrawerDescription>
          {playerName(live.players, completion.player_id) ? `by ${playerName(live.players, completion.player_id)}` : ""}
          {completion.caption ? ` · “${completion.caption}”` : ""}
        </DrawerDescription>
      </DrawerHeader>
      <div className="px-4">
        <div className="mx-auto aspect-square w-full max-w-80 overflow-hidden rounded-xl bg-muted">
          {photo && <img src={photo} alt={quest?.title ?? ""} className="size-full object-cover" />}
        </div>
        {counts.length > 0 && <ReactionChips counts={counts} large className="mt-3 justify-center" />}
      </div>
      <DrawerFooter>
        {mine ? (
          <p className="text-center text-sm text-muted-foreground">That's your photo. Let everyone else hype it up.</p>
        ) : (
          <div className="flex justify-center gap-2">
            {REACTIONS.map((emoji) => (
              <button
                key={emoji}
                aria-label={`React ${emoji}`}
                aria-pressed={reacted(emoji)}
                disabled={busy !== null}
                onClick={() => react(emoji)}
                className={cn(
                  "grid size-14 place-items-center rounded-2xl text-3xl transition-transform active:scale-90",
                  reacted(emoji) ? "bg-coral/20 ring-2 ring-coral" : "bg-muted",
                  busy === emoji && "animate-pulse",
                )}
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </DrawerFooter>
    </div>
  )
}

/** "Someone reacted to your challenge": a pop-up when anyone hypes one of your crew's photos. */
function useReactionToasts(live: Live, me: Player) {
  const seen = useRef<Set<string> | null>(null)
  useEffect(() => {
    if (!seen.current) {
      seen.current = new Set(live.reactions.map((r) => r.id))
      return
    }
    for (const r of live.reactions) {
      if (seen.current.has(r.id)) continue
      seen.current.add(r.id)
      if (r.player_id === me.id) continue
      const post = live.completions.find((c) => c.id === r.completion_id)
      if (!post || post.team !== me.team) continue
      const who = playerName(live.players, r.player_id) ?? "Someone"
      const quest = questById(post.quest_id)
      toast(`${who} reacted ${r.emoji} to your crew's "${quest?.title ?? "photo"}"`)
    }
  }, [live.reactions, live.completions, live.players, me.id, me.team])
}

function TimeUp({ board, idx }: { board: ReturnType<typeof scoreboard>; idx: number }) {
  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-ink/95 px-6 pt-[10dvh] pb-10 text-paper">
      <p className="font-mono text-xs tracking-[0.3em] text-lime uppercase">0:00</p>
      <h2 className="font-display mt-3 text-6xl uppercase">
        Time<span className="text-coral">!</span>
      </h2>
      <p className="mt-3 text-lg text-paper/85">Head back to the room. Final results drop on the big screen.</p>
      <div className="mt-8 text-ink">
        <Standings board={board} highlight={idx} />
      </div>
    </div>
  )
}

// ---------- after ----------

function Results({ live, me }: { live: Live; me: Player }) {
  const session = live.session!
  const board = scoreboard(live.teams, live.completions, live.players)
  const idx = me.team
  const mine = idx === null ? undefined : board.find((r) => r.team.idx === idx)
  const style = idx === null ? null : teamStyle(idx)
  const ours = live.completions.filter((c) => c.team === idx && c.ai_status !== "pending").reverse()
  const [recap, setRecap] = useState(false)
  useReactionToasts(live, me)

  return (
    <div className="mx-auto min-h-dvh max-w-md pb-12">
      <div className="px-6 pt-6 pb-8" style={style ? { background: style.color, color: style.ink } : undefined}>
        <Logo className="text-3xl" dotClassName={style?.ink === "#ffffff" ? "bg-paper" : undefined} />
        <p className="mt-10 font-mono text-xs tracking-[0.3em] uppercase opacity-80">Final</p>
        {mine ? (
          <>
            <h1 className="font-display mt-2 text-7xl">#{mine.rank}</h1>
            <p className="mt-2 font-heading text-2xl font-bold">{mine.team.name}</p>
            <p className="mt-1 font-mono">
              {mine.xp.toLocaleString()} XP · {mine.done} {mine.done === 1 ? "quest" : "quests"}
            </p>
            {mine.rank === 1 && mine.xp > 0 && <p className="mt-3 font-hand text-2xl">crew of the round.</p>}
          </>
        ) : (
          <h1 className="font-display mt-2 text-5xl uppercase">That's a wrap</h1>
        )}
        <Button
          size="lg"
          onClick={() => setRecap(true)}
          className="mt-6 h-12 w-full rounded-full text-base font-semibold"
          style={style ? { background: style.ink, color: style.color } : undefined}
        >
          <PlayIcon data-icon="inline-start" /> Watch the recap
        </Button>
      </div>
      {recap && (
        <Recap
          live={live}
          highlight={idx}
          onClose={() => setRecap(false)}
          finale={
            session.survey_url ? (
              <Button asChild size="lg" className="h-12 w-full rounded-full bg-coral text-base font-semibold text-white hover:bg-coral/90">
                <a href={session.survey_url} target="_blank" rel="noreferrer">
                  How did that feel? Take the survey <ExternalLinkIcon data-icon="inline-end" />
                </a>
              </Button>
            ) : null
          }
        />
      )}

      <section className="px-5 pt-6">
        <div className="rounded-3xl bg-ink p-5 text-paper shadow-card">
          <p className="font-mono text-[11px] tracking-widest text-lime uppercase">2 minutes, huge help</p>
          <h2 className="mt-2 font-heading text-2xl leading-tight font-bold">How did that feel?</h2>
          <p className="mt-1 text-sm text-paper/75">Tell us what worked, what didn't, and whether you'd play this with your friends.</p>
          {session.survey_url ? (
            <Button asChild size="lg" className="mt-4 h-12 w-full rounded-full bg-coral text-base font-semibold text-white hover:bg-coral/90">
              <a href={session.survey_url} target="_blank" rel="noreferrer">
                Take the survey <ExternalLinkIcon data-icon="inline-end" />
              </a>
            </Button>
          ) : (
            <p className="mt-4 rounded-xl bg-paper/10 px-3 py-2 text-sm">The feedback link will show up here in a moment.</p>
          )}
        </div>
      </section>

      <section className="px-5 pt-8">
        <h2 className="font-mono text-[11px] tracking-widest text-muted-foreground uppercase">Standings</h2>
        <div className="mt-3">
          <Standings board={board} highlight={idx} />
        </div>
      </section>

      <LiveFeed live={live} me={me} className="pt-8" title="React before the recap: the crowd favorite gets its own slide" />

      {ours.length > 0 && (
        <section className="px-5 pt-8">
          <h2 className="font-mono text-[11px] tracking-widest text-muted-foreground uppercase">Your crew's memories</h2>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {ours.map((c, i) => (
              <PhotoTile key={c.id} completion={c} by={playerName(live.players, c.player_id)} className={i % 2 ? "rotate-[1.5deg]" : "rotate-[-1.5deg]"} />
            ))}
          </div>
        </section>
      )}

      <section className="px-6 pt-10 text-center">
        <p className="font-hand text-xl">that was one round of plore.</p>
        <p className="mx-auto mt-2 max-w-xs text-sm text-muted-foreground">
          The real thing: a fresh bucket list for your friend group every week, a crew leaderboard, and a recap of everything you did together.
        </p>
        <a href="/" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-coral">
          Peek at the full app <ChevronRightIcon className="size-4" />
        </a>
      </section>
    </div>
  )
}
