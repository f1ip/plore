import { useMemo, useRef } from "react"
import {
  CameraIcon,
  ChevronRightIcon,
  FlameIcon,
  GraduationCapIcon,
  ImageIcon,
  MoonIcon,
  PlayIcon,
  PlusIcon,
  SettingsIcon,
  Share2Icon,
  TicketIcon,
  Trash2Icon,
  UsersIcon,
} from "lucide-react"
import { toast } from "sonner"

import { computeAchievements, profileTotals } from "@/lib/achievements"
import { renderShareCard } from "@/lib/recap-render"
import { shareImage } from "@/lib/share"
import { awards, level, weekStreak, XP_PER_LEVEL } from "@/lib/stats"
import { allSpaces, useStore } from "@/lib/store"
import { useTheme } from "@/lib/theme"
import { useUi } from "@/lib/ui"
import { useCrewList, useSwitchCrew } from "@/lib/use-crews"
import { useRecapData } from "@/lib/use-recap-data"
import { useCountUp, useCountUpInt } from "@/lib/use-count-up"
import { AchievementsSection, TrophyCase, type CrewAward } from "@/components/achievements"
import { MemberAvatar, Sparkle, StickyNote } from "@/components/brand"
import { CrewMark } from "@/components/crews"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Progress } from "@/components/ui/progress"
import { Switch } from "@/components/ui/switch"

const PHOTO_SIZE = 512

/** Center-crops a picked image to a square and shrinks it to a small JPEG. */
async function squarePhoto(file: File) {
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = Math.min(PHOTO_SIZE, side)
  canvas
    .getContext("2d")!
    .drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL("image/jpeg", 0.85)
}

export function Profile() {
  const me = useStore((s) => s.me)!
  const crew = useStore((s) => s.crew)!
  const week = useStore((s) => s.week)!
  const members = useStore((s) => s.members)
  const events = useStore((s) => s.events)
  const memories = useStore((s) => s.memories)
  const pastSeasons = useStore((s) => s.pastSeasons)
  const savedCrews = useStore((s) => s.savedCrews)
  const pro = useStore((s) => s.pro)
  const campusRequest = useStore((s) => s.campusRequest)
  const setMe = useStore((s) => s.setMe)
  const setUi = useUi((s) => s.set)
  const { resolvedTheme, setTheme } = useTheme()
  const data = useRecapData()
  const crews = useCrewList()
  const switchTo = useSwitchCrew()
  const fileRef = useRef<HTMLInputElement>(null)

  // Your profile spans every crew you're in.
  const spaces = useMemo(
    () => allSpaces(useStore.getState()),
    [crew, week, members, events, memories, pastSeasons, savedCrews], // eslint-disable-line react-hooks/exhaustive-deps
  )
  const totals = useMemo(() => profileTotals(spaces), [spaces])
  const achievements = useMemo(() => computeAchievements(totals), [totals])
  const seasonAwards = useMemo<CrewAward[]>(
    () =>
      spaces.flatMap((s) =>
        s.crew
          ? awards(s.members, s.events, s.crew.seasonStart)
              .filter((a) => a.member.id === "me")
              .map((a) => ({ ...a, crew: s.crew!.name }))
          : [],
      ),
    [spaces],
  )
  const totalXp = totals.myEvents.reduce((sum, e) => sum + e.xp, 0)
  const lvl = level(totalXp)
  const shownXp = useCountUpInt(totalXp)
  const levelPct = useCountUp((lvl.into / XP_PER_LEVEL) * 100)
  const streak = weekStreak(totals.myEvents, "me", week.start)

  const pickPhoto = async (file?: File) => {
    if (!file) return
    try {
      setMe({ photo: await squarePhoto(file) })
      toast.success("Profile photo updated")
    } catch {
      toast.error("Couldn't read that image. Try a different one.")
    }
  }

  const share = async () => {
    if (!data) return
    const res = await shareImage({
      blob: await renderShareCard(data),
      filename: "plore-season.png",
      title: "Our season on plore",
      text: "Life is better when you play.",
    })
    if (res === "downloaded") toast.success("Season card saved")
  }

  return (
    <div className="px-5 pt-5 pb-28">
      <div className="flex items-center justify-between">
        <p className="font-mono text-[11px] tracking-widest text-muted-foreground uppercase">Profile</p>
        <Button variant="ghost" size="icon-lg" className="rounded-full" aria-label="Settings" onClick={() => setUi({ settingsOpen: true })}>
          <SettingsIcon className="size-5" />
        </Button>
      </div>

      <div className="mt-2 flex items-center gap-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="relative shrink-0 rounded-full" aria-label="Change profile photo">
              <MemberAvatar member={me} className="size-20 text-3xl" />
              <span className="absolute -right-0.5 -bottom-0.5 grid size-7 place-items-center rounded-full border-2 border-background bg-ink text-paper dark:bg-paper dark:text-ink">
                <CameraIcon className="size-3.5" />
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onSelect={() => fileRef.current?.click()}>
              <ImageIcon /> Choose from camera roll
            </DropdownMenuItem>
            {me.photo && (
              <DropdownMenuItem variant="destructive" onSelect={() => setMe({ photo: undefined })}>
                <Trash2Icon /> Remove photo
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            pickPhoto(e.target.files?.[0])
            e.target.value = ""
          }}
        />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-4xl">{me.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {crews.length > 1 ? `${crews.length} crews` : crew.name} {pro && <span className="ml-1 rounded-full bg-lime px-2 py-0.5 text-[10px] font-semibold text-ink">PLORE+</span>}
          </p>
        </div>
      </div>

      <div className="mt-5 rounded-2xl bg-card p-4 shadow-card">
        <div className="flex items-baseline justify-between">
          <span className="font-heading text-lg font-bold">Level {lvl.level}</span>
          <span className="font-mono text-xs text-muted-foreground">
            {lvl.into}/{XP_PER_LEVEL} XP
          </span>
        </div>
        <Progress value={levelPct} className="mt-2 h-2 [&>[data-slot=progress-indicator]]:bg-coral" />
        <div className="mt-4 grid grid-cols-3 text-center">
          <Mini value={shownXp.toLocaleString()} label="Total XP" />
          <Mini value={`${totals.myEvents.length}`} label="Challenges" />
          <Mini
            value={
              <span className="inline-flex items-center gap-1">
                {streak}
                <FlameIcon className="size-4 text-coral" />
              </span>
            }
            label="Week streak"
          />
        </div>
      </div>

      {data && (
        <section className="relative mt-8">
          <div className="rotate-[-1.5deg] rounded-sm bg-white p-6 text-ink shadow-[0_14px_40px_-16px_rgba(0,0,0,0.35)]">
            <div className="flex items-start justify-between">
              <h2 className="font-display text-5xl">
                YOUR
                <br />
                SEASON
              </h2>
              <Sparkle className="size-6 text-coral" />
            </div>
            <p className="mt-2 font-mono text-[10px] tracking-widest text-ink/50">{data.rangeLabel}</p>
            <div className="mt-4 divide-y divide-ink/10">
              <Row value={data.recap.completed} label="Challenges completed" />
              <Row value={data.recap.places} label="New places explored" />
              <Row value={data.recap.hoursOutside} label="Hours outside" />
              <Row value={data.recap.chaotic || "∞"} label="Chaotic memories" />
            </div>
            <div className="mt-5 flex gap-2">
              <Button className="flex-1 rounded-full" onClick={() => setUi({ recapOpen: true })}>
                <PlayIcon data-icon="inline-start" /> Play recap
              </Button>
              <Button variant="outline" className="rounded-full border-ink/15 bg-white text-ink hover:bg-paper" onClick={share} aria-label="Share season card">
                <Share2Icon />
              </Button>
            </div>
          </div>
          <StickyNote className="absolute -right-1 -bottom-6 text-sm leading-tight" tilt={-8}>
            do it for
            <br />
            the story.
          </StickyNote>
        </section>
      )}

      <TrophyCase weeklyWins={totals.weeklyWins} seasonWins={totals.seasonWins} seasonAwards={seasonAwards} />

      <AchievementsSection achievements={achievements} />

      <section className="mt-12">
        <h2 className="font-display text-2xl uppercase">Your crews</h2>
        <ul className="mt-4 divide-y rounded-2xl border-2 bg-card">
          {crews.map((c) => (
            <li key={c.id}>
              <button className="flex w-full items-center gap-3 p-3 text-left" onClick={() => switchTo(c)} disabled={c.active}>
                <CrewMark name={c.name} active={c.active} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{c.name}</span>
                  <span className="text-xs text-muted-foreground">
                    Week {c.week} · {c.members} {c.members === 1 ? "member" : "members"}
                  </span>
                </span>
                {c.active ? (
                  <span className="rounded-full bg-coral/15 px-2.5 py-1 text-[11px] font-semibold text-coral">Active</span>
                ) : (
                  <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold">Switch</span>
                )}
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button variant="outline" className="rounded-full" onClick={() => setUi({ addCrew: "create" })}>
            <PlusIcon data-icon="inline-start" /> New crew
          </Button>
          <Button variant="outline" className="rounded-full" onClick={() => setUi({ addCrew: "join" })}>
            <TicketIcon data-icon="inline-start" /> Join a crew
          </Button>
        </div>
      </section>

      {!pro && (
        <button
          onClick={() => setUi({ premiumOpen: true })}
          className="mt-12 flex w-full items-center gap-4 rounded-2xl bg-lime p-4 text-left text-ink"
        >
          <span className="flex-1">
            <span className="block font-display text-2xl">plore+</span>
            <span className="text-sm">HD recap videos, unlimited custom challenges, season awards for the whole crew.</span>
          </span>
          <ChevronRightIcon />
        </button>
      )}

      <ul className="mt-8 divide-y rounded-2xl bg-card shadow-card">
        <li>
          <label className="flex items-center gap-3 p-4">
            <MoonIcon className="size-5 text-muted-foreground" />
            <span className="flex-1 font-medium">Dark mode</span>
            <Switch checked={resolvedTheme === "dark"} onCheckedChange={(on) => setTheme(on ? "dark" : "light")} />
          </label>
        </li>
        <li>
          <button className="flex w-full items-center gap-3 p-4 text-left" onClick={() => setUi({ inviteOpen: true })}>
            <UsersIcon className="size-5 text-muted-foreground" />
            <span className="flex-1 font-medium">Invite friends</span>
            <span className="font-mono text-sm text-muted-foreground">{crew.code}</span>
          </button>
        </li>
        <li>
          <button className="flex w-full items-center gap-3 p-4 text-left" onClick={() => setUi({ settingsOpen: true })}>
            <SettingsIcon className="size-5 text-muted-foreground" />
            <span className="flex-1 font-medium">Crew settings</span>
            <ChevronRightIcon className="size-4 text-muted-foreground" />
          </button>
        </li>
        <li>
          <button className="flex w-full items-center gap-3 p-4 text-left" onClick={() => setUi({ campus: {} })}>
            <GraduationCapIcon className="size-5 text-muted-foreground" />
            <span className="flex-1 font-medium">For clubs & campuses</span>
            {campusRequest ? (
              <span className="rounded-full bg-lime px-2 py-0.5 text-[10px] font-semibold text-ink">On the list</span>
            ) : (
              <ChevronRightIcon className="size-4 text-muted-foreground" />
            )}
          </button>
        </li>
      </ul>
      <p className="mt-8 text-center text-xs text-muted-foreground">
        {memories.length} {memories.length === 1 ? "memory" : "memories"} saved. Yours forever, free.
      </p>
    </div>
  )
}

function Mini({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div>
      <div className="font-mono text-lg font-semibold tabular-nums">{value}</div>
      <div className="text-[10px] tracking-wider text-muted-foreground uppercase">{label}</div>
    </div>
  )
}

function Row({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-5 py-3">
      <span className="w-14 font-mono text-2xl font-semibold">{value}</span>
      <span className="font-mono text-[11px] tracking-widest uppercase">{label}</span>
    </div>
  )
}
