import { useEffect, useRef, useState } from "react"
import QRCode from "qrcode"
import {
  ArrowRightIcon,
  CheckIcon,
  CrownIcon,
  LinkIcon,
  Loader2Icon,
  MinusIcon,
  PlayIcon,
  PlusIcon,
  RotateCcwIcon,
  ScanEyeIcon,
  ShuffleIcon,
  SquareIcon,
  TimerIcon,
  WifiOffIcon,
  XIcon,
  ZapIcon,
} from "lucide-react"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import { Logo, Sparkle } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import {
  createSession,
  joinUrl,
  isPending,
  makeTeams,
  reactionCounts,
  roundEndsAt,
  ruleOn,
  scoreboard,
  updateSession,
  type Completion,
  type Phase,
} from "@/live/api"
import { PhotoTile, Standings, TeamDot, howItWorks } from "@/live/parts"
import { Recap } from "@/live/recap"
import { FLASH_QUESTS, MAX_TEAMS, ROUND_MINUTES, questById, suggestedTeams, teamStyle } from "@/live/quests"
import { formatClock, useLive, useNow, usePhoto } from "@/live/use-live"

type Live = ReturnType<typeof useLive>

const LAST_KEY = "plore-live-host"

function readLast() {
  try {
    return localStorage.getItem(LAST_KEY)
  } catch {
    return null
  }
}

export function HostApp() {
  const [code, setCode] = useState(() => new URLSearchParams(location.search).get("s")?.toUpperCase() || null)
  const live = useLive(code)

  const open = (c: string | null) => {
    history.replaceState(null, "", c ? `?s=${c}` : location.pathname)
    try {
      if (c) localStorage.setItem(LAST_KEY, c)
    } catch {
      // Not remembering the last session is fine.
    }
    setCode(c)
  }

  if (!code) return <Setup onOpen={open} />
  if (!live.loaded)
    return (
      <div className="grid min-h-dvh place-items-center">
        <Logo className="animate-pulse text-7xl" />
      </div>
    )
  if (!live.session)
    return (
      <div className="grid min-h-dvh place-items-center text-center">
        <div>
          <p className="text-lg">No session called {code}.</p>
          <Button className="mt-4 rounded-full" onClick={() => open(null)}>
            Start a new one
          </Button>
        </div>
      </div>
    )
  return <Stage live={live} onNew={() => open(null)} />
}

// ---------- setup ----------

function Setup({ onOpen }: { onOpen: (code: string) => void }) {
  const [minutes, setMinutes] = useState(ROUND_MINUTES)
  const [survey, setSurvey] = useState("")
  const [busy, setBusy] = useState(false)
  const last = readLast()

  const start = async () => {
    setBusy(true)
    try {
      onOpen(await createSession({ durationSec: minutes * 60, surveyUrl: survey }))
    } catch (e) {
      toast.error("Couldn't create the session", { description: e instanceof Error ? e.message : undefined })
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-dvh place-items-center bg-ink px-6 text-paper">
      <div className="w-full max-w-lg">
        <Logo className="text-7xl text-paper" />
        <h1 className="mt-4 font-heading text-3xl font-bold">Run the live demo</h1>
        <div className="mt-8 flex flex-col gap-6">
          <div>
            <p className="mb-2 text-sm font-medium">Round length</p>
            <div className="flex gap-2">
              {[10, 15, 20].map((m) => (
                <button
                  key={m}
                  onClick={() => setMinutes(m)}
                  className={cn("h-11 flex-1 rounded-xl border border-paper/25 font-mono", minutes === m && "border-lime bg-lime text-ink")}
                >
                  {m} min
                </button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="survey" className="mb-2 block text-sm font-medium">
              Feedback survey link <span className="text-paper/50">(optional, you can add it later)</span>
            </label>
            <Input
              id="survey"
              className="h-11 rounded-xl border-paper/25 bg-paper/5 text-paper placeholder:text-paper/40"
              placeholder="https://forms.gle/…"
              value={survey}
              onChange={(e) => setSurvey(e.target.value)}
            />
          </div>
          <Button size="lg" disabled={busy} onClick={start} className="h-14 rounded-full bg-coral text-lg font-semibold text-white hover:bg-coral/90">
            {busy ? <Loader2Icon className="animate-spin" /> : <>Open the lobby <ArrowRightIcon data-icon="inline-end" /></>}
          </Button>
          {last && (
            <button className="text-sm text-paper/60 underline-offset-4 hover:underline" onClick={() => onOpen(last)}>
              Resume session {last}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ---------- the projector ----------

const STEPS: { phase: Phase; label: string }[] = [
  { phase: "lobby", label: "Join" },
  { phase: "teams", label: "Find your crew" },
  { phase: "playing", label: "Play" },
  { phase: "ended", label: "Results" },
]

function Stage({ live, onNew }: { live: Live; onNew: () => void }) {
  const session = live.session!
  const phase = session.phase

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center gap-6 border-b px-8 py-4">
        <Logo className="text-4xl" />
        <ol className="flex items-center gap-2 font-mono text-xs tracking-widest uppercase">
          {STEPS.map((s, i) => {
            const at = STEPS.findIndex((x) => x.phase === phase)
            return (
              <li key={s.phase} className="flex items-center gap-2">
                {i > 0 && <span className="h-px w-6 bg-border" />}
                <span className={cn("rounded-full px-3 py-1", i === at ? "bg-ink text-paper" : i < at ? "text-foreground" : "text-muted-foreground")}>
                  {s.label}
                </span>
              </li>
            )
          })}
        </ol>
        <div className="flex-1" />
        {live.offline && (
          <span className="flex items-center gap-1.5 text-sm text-coral">
            <WifiOffIcon className="size-4" /> Reconnecting
          </span>
        )}
        {(phase === "playing" || phase === "ended") && <RefereeQueue live={live} />}
        <SurveyLink live={live} />
        {phase !== "lobby" && <MiniJoin code={session.code} />}
      </header>

      <main className="flex-1 px-8 py-8">
        {phase === "lobby" && <LobbyStage live={live} />}
        {phase === "teams" && <TeamsStage live={live} />}
        {phase === "playing" && <PlayingStage live={live} />}
        {phase === "ended" && <ResultsStage live={live} onNew={onNew} />}
      </main>
    </div>
  )
}

function Qr({ text, className }: { text: string; className?: string }) {
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => {
    QRCode.toDataURL(text, { width: 900, margin: 1, errorCorrectionLevel: "M", color: { dark: "#171719", light: "#ffffff" } }).then(setSrc)
  }, [text])
  return src ? <img src={src} alt={`QR code for ${text}`} className={cn("aspect-square", className)} /> : <div className={cn("aspect-square bg-muted", className)} />
}

const shortUrl = (url: string) => url.replace(/^https?:\/\//, "")

function MiniJoin({ code }: { code: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-card p-2 pr-4 shadow-card">
      <Qr text={joinUrl(code)} className="size-16" />
      <div className="text-xs leading-tight">
        <p className="font-semibold">Late? Scan to join</p>
        <p className="font-mono text-muted-foreground">code {code}</p>
      </div>
    </div>
  )
}

function SurveyLink({ live }: { live: Live }) {
  const session = live.session!
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(session.survey_url ?? "")
  const save = async () => {
    await updateSession(session.code, { survey_url: draft.trim() || null })
    live.refresh()
    setOpen(false)
    toast.success(draft.trim() ? "Survey link saved" : "Survey link removed")
  }
  return (
    <div className="relative">
      <Button variant="outline" className="rounded-full" onClick={() => setOpen(!open)}>
        <LinkIcon data-icon="inline-start" />
        {session.survey_url ? "Survey linked" : "Add survey link"}
      </Button>
      {open && (
        <form
          className="absolute top-12 right-0 z-30 flex w-96 gap-2 rounded-2xl bg-card p-3 shadow-xl ring-1 ring-border"
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <Input autoFocus className="h-10 rounded-xl" placeholder="https://forms.gle/…" value={draft} onChange={(e) => setDraft(e.target.value)} />
          <Button type="submit" className="h-10 rounded-xl">
            Save
          </Button>
        </form>
      )}
    </div>
  )
}

function Controls({ children }: { children: React.ReactNode }) {
  return <div className="sticky bottom-0 -mx-8 mt-10 flex items-center gap-3 border-t bg-background/90 px-8 py-4 backdrop-blur">{children}</div>
}

// ---------- 1. join ----------

function LobbyStage({ live }: { live: Live }) {
  const session = live.session!
  const n = live.players.length
  const [count, setCount] = useState<number | null>(null)
  const teams = Math.max(1, Math.min(MAX_TEAMS, n || 1, count ?? suggestedTeams(n)))
  const [busy, setBusy] = useState(false)
  const url = joinUrl(session.code)
  const per = n ? `${Math.floor(n / teams)}${n % teams ? `–${Math.ceil(n / teams)}` : ""}` : "–"

  const drop = async () => {
    setBusy(true)
    try {
      await makeTeams(session.code, live.players, teams)
      live.refresh()
    } catch (e) {
      toast.error("Couldn't make teams", { description: e instanceof Error ? e.message : undefined })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,26rem)_1fr]">
        <div className="rounded-3xl bg-white p-6 text-ink shadow-card">
          <Qr text={url} className="w-full" />
          <p className="mt-4 text-center font-mono text-sm break-all">{shortUrl(url)}</p>
          <p className="mt-1 text-center text-sm text-ink/60">
            or type code <span className="font-mono font-semibold text-ink">{session.code}</span>
          </p>
        </div>

        <div>
          <h1 className="font-display text-8xl uppercase">
            Scan to play<span className="text-coral">.</span>
          </h1>
          <p className="mt-4 max-w-2xl text-2xl text-muted-foreground">
            {Math.round(session.duration_sec / 60)} minutes. Crews of 3–5. A bucket list of easy side quests to do together, right around here. Prove each one with a photo.
          </p>
          <p className="mt-10 font-mono text-sm tracking-widest text-muted-foreground uppercase">
            <span className="font-display mr-3 align-middle text-6xl text-foreground tabular-nums">{n}</span>
            {n === 1 ? "person" : "people"} in
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {live.players.map((p) => (
              <span key={p.id} className="animate-badge-pop rounded-full bg-card px-4 py-2 text-lg font-medium shadow-card">
                {p.name}
              </span>
            ))}
          </div>
          <ol className="mt-12 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {howItWorks(Math.round(session.duration_sec / 60)).map((s, i) => (
              <li key={s.title} className="rounded-2xl bg-card p-4 shadow-card">
                <s.icon className="size-5 text-coral" />
                <p className="mt-2 font-heading font-bold">
                  <span className="mr-1.5 font-mono text-xs text-muted-foreground">{i + 1}</span>
                  {s.title}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <Controls>
        <span className="text-sm text-muted-foreground">Teams</span>
        <Button variant="outline" size="icon-lg" className="rounded-full" aria-label="Fewer teams" disabled={teams <= 1} onClick={() => setCount(teams - 1)}>
          <MinusIcon />
        </Button>
        <span className="w-44 text-center font-mono text-sm">
          {teams} {teams === 1 ? "team" : "teams"} of {per}
        </span>
        <Button variant="outline" size="icon-lg" className="rounded-full" aria-label="More teams" disabled={teams >= Math.min(MAX_TEAMS, n)} onClick={() => setCount(teams + 1)}>
          <PlusIcon />
        </Button>
        <div className="flex-1" />
        <Button size="lg" disabled={!n || busy} onClick={drop} className="h-12 rounded-full px-6 text-base font-semibold">
          {busy ? <Loader2Icon className="animate-spin" /> : <>Drop the teams <ShuffleIcon data-icon="inline-end" /></>}
        </Button>
      </Controls>
    </>
  )
}

// ---------- 2. find your crew ----------

function TeamsStage({ live }: { live: Live }) {
  const session = live.session!
  const [busy, setBusy] = useState(false)
  const checkedIn = live.players.filter((p) => p.found).length
  const minutes = Math.round(session.duration_sec / 60)

  const start = async () => {
    setBusy(true)
    try {
      await updateSession(session.code, { phase: "playing", started_at: new Date().toISOString() })
      live.refresh()
    } finally {
      setBusy(false)
    }
  }

  const reshuffle = async () => {
    setBusy(true)
    try {
      await makeTeams(session.code, live.players, live.teams.length || 1)
      live.refresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <h1 className="font-display text-8xl uppercase">
        Find your crew<span className="text-coral">.</span>
      </h1>
      <p className="mt-4 max-w-3xl text-2xl text-muted-foreground">
        Your phone just turned your team's color. Find the matching screens, then tap <span className="font-semibold text-foreground">We found each other</span>.
      </p>
      <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {live.teams.map((t) => {
          const style = teamStyle(t.idx)
          const crew = live.players.filter((p) => p.team === t.idx)
          const ready = crew.length > 0 && crew.every((p) => p.found)
          return (
            <div key={t.idx} className="overflow-hidden rounded-3xl bg-card shadow-card">
              <div className="flex items-center justify-between px-5 py-4" style={{ background: style.color, color: style.ink }}>
                <div>
                  <p className="font-mono text-[11px] tracking-widest uppercase opacity-75">Team {style.label}</p>
                  <p className="font-heading text-2xl font-bold">{t.name}</p>
                </div>
                {ready && (
                  <span className="flex items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold" style={{ background: style.ink, color: style.color }}>
                    <CheckIcon className="size-4" strokeWidth={3} /> Ready
                  </span>
                )}
              </div>
              <ul className="flex flex-wrap gap-2 p-5">
                {crew.map((p) => (
                  <li key={p.id} className={cn("flex items-center gap-1.5 rounded-full px-3 py-1.5 text-lg", p.found ? "bg-ink text-paper" : "bg-muted text-muted-foreground")}>
                    {p.found && <CheckIcon className="size-4 text-lime" strokeWidth={3} />}
                    {p.name}
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>

      <Controls>
        <span className="font-mono text-sm text-muted-foreground">
          {checkedIn}/{live.players.length} checked in
        </span>
        <Button variant="outline" className="rounded-full" disabled={busy} onClick={reshuffle}>
          <ShuffleIcon data-icon="inline-start" /> Reshuffle
        </Button>
        <div className="flex-1" />
        <Button size="lg" disabled={busy} onClick={start} className="h-12 rounded-full bg-coral px-6 text-base font-semibold text-white hover:bg-coral/90">
          Start the {minutes}:00 round <TimerIcon data-icon="inline-end" />
        </Button>
      </Controls>
    </>
  )
}

// ---------- 3. play ----------

function PlayingStage({ live }: { live: Live }) {
  const session = live.session!
  const now = useNow(500)
  const left = (roundEndsAt(session) ?? now) - now
  const board = scoreboard(live.teams, live.completions, live.players)
  const feed = [...live.completions].reverse().slice(0, 9)
  const dropped = new Set((session.flash ?? []).map((f) => f.id))
  const teamName = (idx: number) => live.teams.find((t) => t.idx === idx)?.name ?? teamStyle(idx).name

  // Give stragglers' uploads the grace window, then call it.
  const ended = useRef(false)
  useEffect(() => {
    if (left < -25_000 && !ended.current) {
      ended.current = true
      updateSession(session.code, { phase: "ended" }).then(live.refresh)
    }
  }, [left, session.code, live.refresh])

  const flash = async (id: string) => {
    await updateSession(session.code, { flash: [...(session.flash ?? []), { id, at: new Date().toISOString() }] })
    live.refresh()
  }

  const extend = async () => {
    // Past zero already? Restart the clock from now with two minutes on it.
    const elapsed = Math.floor((now - new Date(session.started_at!).getTime()) / 1000)
    await updateSession(session.code, { duration_sec: Math.max(session.duration_sec, elapsed) + 120 })
    live.refresh()
  }

  return (
    <>
      <div className="grid gap-10 xl:grid-cols-[1.15fr_1fr]">
        <div>
          <p className={cn("font-mono text-[9rem] leading-none font-semibold tabular-nums", left < 60_000 && "text-coral")}>
            {left > 0 ? formatClock(left) : "Time!"}
          </p>
          <p className="mt-3 text-xl text-muted-foreground">
            {left > 0 ? "Be back in the room before the buzzer." : "Everyone back to the room. Results in a moment."}
          </p>
          <RefereeStrip live={live} />
          <div className="mt-10">
            <Standings board={board} large />
          </div>
        </div>

        <div>
          <h2 className="flex items-center gap-2 font-mono text-sm tracking-widest text-muted-foreground uppercase">
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-coral opacity-75" />
              <span className="relative inline-flex size-2.5 rounded-full bg-coral" />
            </span>
            Live from the field
          </h2>
          {feed.length ? (
            <div className="mt-4 grid grid-cols-3 gap-4">
              {feed.map((c, i) => (
                <PhotoTile key={c.id} completion={c} teamName={teamName(c.team)} reactions={reactionCounts(live.reactions, c.id)} className={i % 2 ? "rotate-[1.5deg]" : "rotate-[-1.5deg]"} />
              ))}
            </div>
          ) : (
            <p className="mt-4 rounded-3xl border-2 border-dashed p-10 text-center text-lg text-muted-foreground">
              Photos show up here the second a crew posts one.
            </p>
          )}
        </div>
      </div>

      <Controls>
        <span className="flex items-center gap-1.5 text-sm font-medium">
          <ZapIcon className="size-4 text-coral" /> Drop a flash quest:
        </span>
        <div className="flex flex-wrap gap-2">
          {FLASH_QUESTS.map((q) => (
            <Button key={q.id} variant="outline" className="rounded-full" disabled={dropped.has(q.id) || left <= 0} onClick={() => flash(q.id)}>
              {dropped.has(q.id) && <CheckIcon data-icon="inline-start" />}
              {q.title}
            </Button>
          ))}
        </div>
        <div className="flex-1" />
        <Button variant="outline" className="rounded-full" onClick={extend}>
          <PlusIcon data-icon="inline-start" /> 2 min
        </Button>
        <Button
          className="rounded-full bg-ink text-paper hover:bg-ink/90"
          onClick={async () => {
            ended.current = true
            await updateSession(session.code, { phase: "ended" })
            live.refresh()
          }}
        >
          <SquareIcon data-icon="inline-start" /> End round
        </Button>
      </Controls>
    </>
  )
}

/**
 * The presenter's backstage referee: every photo waiting for a verdict, with pass/no buttons.
 * Lives in a slide-out so the projector keeps the "AI referee" illusion.
 */
function RefereeQueue({ live }: { live: Live }) {
  const queue = live.completions.filter(isPending)
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" className="relative rounded-full">
          <ScanEyeIcon data-icon="inline-start" />
          Referee queue
          {queue.length > 0 && (
            <span className="ml-1 grid min-w-5 place-items-center rounded-full bg-coral px-1.5 font-mono text-[11px] text-white">{queue.length}</span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-[28rem] overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Referee queue</SheetTitle>
          <SheetDescription>
            Photos waiting for a verdict, oldest first. Pass to award the XP, or say no with a reason the crew will see.
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-4 px-4 pb-6">
          {queue.length ? (
            queue.map((c) => <QueueItem key={c.id} completion={c} live={live} />)
          ) : (
            <p className="rounded-2xl border-2 border-dashed p-6 text-center text-sm text-muted-foreground">Nothing waiting.</p>
          )}
          {queue.length > 1 && (
            <Button
              variant="outline"
              className="rounded-full"
              onClick={async () => {
                await Promise.all(queue.map((c) => ruleOn(c, true, "Looks good!")))
                live.refresh()
              }}
            >
              <CheckIcon data-icon="inline-start" /> Pass all {queue.length}
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

/** For a quick No with nothing typed: still says "retake", but with some flair for the blooper reel. */
const NO_REASONS = [
  "The referee squinted. The referee tilted their head. The referee says retake.",
  "Bold submission. Wrong quest. Try again!",
  "That's a photo, technically. Just not of the quest. Retake!",
  "The vibes are immaculate. The evidence is not. Retake it.",
  "Nice try. The referee has seen things, and this isn't one of them. Retake!",
  "Close, but the quest is hiding somewhere outside this frame. Go find it!",
  "Great energy, wrong quest. Read the checklist and try again!",
]

const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)]

function QueueItem({ completion, live }: { completion: Completion; live: Live }) {
  const photo = usePhoto(completion.id)
  const quest = questById(completion.quest_id)
  const style = teamStyle(completion.team)
  const [reason, setReason] = useState("")
  const [busy, setBusy] = useState(false)
  const rule = async (approved: boolean) => {
    setBusy(true)
    try {
      await ruleOn(completion, approved, reason.trim() || (approved ? "Looks good!" : pick(NO_REASONS)))
      live.refresh()
    } catch {
      toast.error("Couldn't save that call")
      setBusy(false)
    }
  }
  return (
    <div className="overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-border">
      <div className="aspect-square bg-muted">{photo && <img src={photo} alt="" className="size-full object-cover" />}</div>
      <div className="flex flex-col gap-2 p-3">
        <span className="w-fit rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: style.color, color: style.ink }}>
          {live.teams.find((t) => t.idx === completion.team)?.name ?? style.name}
        </span>
        <p className="font-heading font-bold">{quest?.title}</p>
        <p className="text-xs text-muted-foreground">Needs: {quest?.check}</p>
        {completion.caption && <p className="font-hand">"{completion.caption}"</p>}
        <Input className="h-9 rounded-xl" placeholder="Reason the crew sees (blank = a random roast)" value={reason} onChange={(e) => setReason(e.target.value)} />
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1 rounded-full" disabled={busy} onClick={() => rule(false)}>
            <XIcon data-icon="inline-start" /> No
          </Button>
          <Button className="flex-1 rounded-full" disabled={busy} onClick={() => rule(true)}>
            <CheckIcon data-icon="inline-start" /> Pass
          </Button>
        </div>
      </div>
    </div>
  )
}

/** How hard the AI referee has been working, plus its latest "no" for the room to enjoy. */
function RefereeStrip({ live }: { live: Live }) {
  const checked = live.attempts.length
  if (!checked) return null
  const rejected = live.attempts.filter((a) => !a.approved)
  const latest = rejected.at(-1)
  const teamName = (idx: number) => live.teams.find((t) => t.idx === idx)?.name ?? teamStyle(idx).name
  return (
    <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-card px-5 py-3 shadow-card">
      <span className="flex items-center gap-2 font-mono text-sm">
        <ScanEyeIcon className="size-5 text-coral" />
        AI referee: {checked} checked · {rejected.length} rejected
      </span>
      {latest && (
        <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
          Latest no, to {teamName(latest.team)}: "{latest.reason}"
        </span>
      )}
    </div>
  )
}

// ---------- 4. results ----------

function ResultsStage({ live, onNew }: { live: Live; onNew: () => void }) {
  const session = live.session!
  const board = scoreboard(live.teams, live.completions, live.players)
  const winner = board[0]
  const wall = [...live.completions].reverse()
  // The recap rolls as soon as the round ends; replay it from the controls.
  const [recap, setRecap] = useState(true)
  const teamName = (idx: number) => live.teams.find((t) => t.idx === idx)?.name ?? teamStyle(idx).name

  return (
    <>
      <div className="grid gap-12 xl:grid-cols-[1.3fr_1fr]">
        <div>
          {winner && winner.xp > 0 && (
            <div className="flex items-center gap-6">
              <CrownIcon className="animate-crown size-20 text-coral" />
              <div>
                <p className="font-mono text-sm tracking-widest text-muted-foreground uppercase">Crew of the round</p>
                <h1 className="font-display text-8xl uppercase">
                  <TeamDot idx={winner.team.idx} className="mr-4 size-10 align-middle" />
                  {winner.team.name}
                </h1>
                <p className="mt-2 font-mono text-2xl">
                  {winner.xp.toLocaleString()} XP · {winner.done} {winner.done === 1 ? "quest" : "quests"}
                </p>
              </div>
            </div>
          )}
          <div className="mt-10">
            <Standings board={board} large />
          </div>
          <RefereeStrip live={live} />
        </div>

        <div className="rounded-3xl bg-ink p-8 text-paper">
          <p className="font-mono text-sm tracking-widest text-lime uppercase">Last thing: 2 minutes</p>
          <h2 className="font-display mt-3 text-6xl uppercase">
            How did that feel<span className="text-coral">?</span>
          </h2>
          {session.survey_url ? (
            <>
              <div className="mt-6 w-64 rounded-2xl bg-white p-3">
                <Qr text={session.survey_url} className="w-full" />
              </div>
              <p className="mt-3 text-paper/70">It's also on your phone right now.</p>
            </>
          ) : (
            <p className="mt-6 text-paper/70">Add your survey link (top right) and it appears here and on every phone.</p>
          )}
        </div>
      </div>

      {wall.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-5xl uppercase">
            Today's memories<Sparkle className="mb-5 ml-2 size-6 text-coral" />
          </h2>
          <div className="mt-6 grid grid-cols-3 gap-5 md:grid-cols-4 xl:grid-cols-6">
            {wall.map((c, i) => (
              <PhotoTile key={c.id} completion={c} teamName={teamName(c.team)} reactions={reactionCounts(live.reactions, c.id)} big className={i % 2 ? "rotate-[1.5deg]" : "rotate-[-1.5deg]"} />
            ))}
          </div>
        </section>
      )}

      <Controls>
        <Button size="lg" className="h-12 rounded-full bg-coral px-6 text-base font-semibold text-white hover:bg-coral/90" onClick={() => setRecap(true)}>
          <PlayIcon data-icon="inline-start" /> Play the recap
        </Button>
        <Button
          variant="outline"
          className="rounded-full"
          onClick={async () => {
            // Reopening after the buzzer gives two more minutes, or it would auto-end again right away.
            const elapsed = session.started_at ? Math.floor((Date.now() - new Date(session.started_at).getTime()) / 1000) : 0
            await updateSession(session.code, { phase: "playing", duration_sec: Math.max(session.duration_sec, elapsed + 120) })
            live.refresh()
          }}
        >
          <RotateCcwIcon data-icon="inline-start" /> Reopen round
        </Button>
        <div className="flex-1" />
        <Button className="rounded-full" onClick={onNew}>
          New session <ArrowRightIcon data-icon="inline-end" />
        </Button>
      </Controls>

      {recap && (
        <Recap
          live={live}
          wide
          onClose={() => setRecap(false)}
          finale={
            session.survey_url ? (
              <div className="flex items-center gap-5 rounded-3xl bg-paper p-4 text-ink">
                <Qr text={session.survey_url} className="w-36" />
                <div className="max-w-56">
                  <p className="font-mono text-xs tracking-widest text-coral uppercase">Last thing: 2 minutes</p>
                  <p className="font-heading text-2xl leading-tight font-bold">How did that feel?</p>
                  <p className="mt-1 text-sm text-ink/60">Scan, or tap the survey on your phone.</p>
                </div>
              </div>
            ) : null
          }
        />
      )}
    </>
  )
}
