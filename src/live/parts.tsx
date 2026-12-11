import { BadgeCheckIcon, CameraIcon, CrownIcon, MapPinIcon, ScanEyeIcon, TimerIcon, UsersIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { MemoryImage } from "@/components/brand"
import { type Completion, type Player, type TeamScore } from "@/live/api"
import { EVERYONE_BONUS, LEVEL, QUESTS, XP_BY_DIFFICULTY, questById, teamStyle } from "@/live/quests"
import { usePhoto } from "@/live/use-live"

/** Phone photo → small JPEG data URL (long side 900px). The browser applies EXIF rotation when decoding. */
export async function compressPhoto(file: File) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const scale = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement("canvas")
    canvas.width = Math.round(img.naturalWidth * scale)
    canvas.height = Math.round(img.naturalHeight * scale)
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL("image/jpeg", 0.72)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function TeamDot({ idx, className }: { idx: number; className?: string }) {
  return <span className={cn("inline-block size-3 shrink-0 rounded-full", className)} style={{ background: teamStyle(idx).color }} />
}

/** A posted quest as a polaroid. */
export function PhotoTile({
  completion,
  teamName,
  by,
  className,
  big,
  reactions,
}: {
  completion: Completion
  teamName?: string
  by?: string
  className?: string
  big?: boolean
  /** Totals from reactionCounts(), shown under the caption. */
  reactions?: { emoji: string; n: number }[]
}) {
  const photo = usePhoto(completion.id)
  const quest = questById(completion.quest_id)
  const style = teamStyle(completion.team)
  return (
    <figure className={cn("animate-badge-pop rounded-md bg-white p-1.5 pb-2 text-ink shadow-card", className)}>
      <div className="relative aspect-square overflow-hidden rounded-sm bg-muted">
        {photo ? (
          <img src={photo} alt={quest?.title ?? ""} className="size-full object-cover" />
        ) : (
          <MemoryImage mode={quest?.mode ?? "wildcard"} className="animate-pulse" />
        )}
        {teamName && (
          <span
            className="absolute top-1.5 left-1.5 max-w-[85%] truncate rounded-full px-2 py-0.5 text-[10px] font-semibold"
            style={{ background: style.color, color: style.ink }}
          >
            {teamName}
          </span>
        )}
        {completion.ai_status === "pending" && (
          <span className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-center gap-1 rounded-full bg-ink/80 py-0.5 font-mono text-[9px] tracking-widest text-lime uppercase">
            <ScanEyeIcon className="size-3" /> Referee checking
          </span>
        )}
        {completion.ai_status === "approved" && (
          <span title="Checked by the AI referee" className="absolute right-1.5 bottom-1.5 grid size-6 place-items-center rounded-full bg-white/90 text-coral">
            <BadgeCheckIcon className="size-4" />
          </span>
        )}
      </div>
      <figcaption className={cn("mt-1.5 px-0.5", big ? "text-sm" : "text-[11px]")}>
        <span className="line-clamp-1 font-semibold">{quest?.title}</span>
        {completion.caption && <span className="line-clamp-2 font-hand text-[1.05em] text-ink/70">{completion.caption}</span>}
        {by && <span className="block text-[0.9em] text-ink/50">by {by}</span>}
        {reactions && reactions.length > 0 && <ReactionChips counts={reactions} className="mt-1" />}
      </figcaption>
    </figure>
  )
}

export function ReactionChips({ counts, className, large }: { counts: { emoji: string; n: number }[]; className?: string; large?: boolean }) {
  return (
    <span className={cn("flex flex-wrap gap-1", className)}>
      {counts.map((c) => (
        <span key={c.emoji} className={cn("animate-badge-pop rounded-full bg-ink/8 font-semibold tabular-nums", large ? "px-2.5 py-1 text-lg" : "px-1.5 py-0.5 text-[10px]")}>
          {c.emoji} {c.n}
        </span>
      ))}
    </span>
  )
}

export function Standings({
  board,
  highlight,
  large,
}: {
  board: TeamScore[]
  highlight?: number | null
  large?: boolean
}) {
  const top = Math.max(1, ...board.map((r) => r.xp))
  return (
    <ol className={cn("flex flex-col", large ? "gap-4" : "gap-2")}>
      {board.map((r) => {
        const style = teamStyle(r.team.idx)
        const me = r.team.idx === highlight
        return (
          <li
            key={r.team.idx}
            className={cn(
              "relative flex items-center overflow-hidden rounded-2xl bg-card shadow-card",
              large ? "gap-5 p-5" : "gap-3 p-3",
              me && "ring-2 ring-ink",
            )}
          >
            <span
              aria-hidden
              className="absolute inset-y-0 left-0 opacity-25 transition-[width] duration-700"
              style={{ width: `${(r.xp / top) * 100}%`, background: style.color }}
            />
            <span className={cn("relative w-7 text-center font-mono font-semibold", large && "w-12 text-3xl")}>
              {r.rank === 1 && r.xp > 0 ? <CrownIcon className={cn("mx-auto text-coral", large ? "size-8" : "size-5")} /> : r.rank}
            </span>
            <TeamDot idx={r.team.idx} className={large ? "size-6" : undefined} />
            <span className={cn("relative min-w-0 flex-1 truncate font-heading font-bold", large ? "text-3xl" : "text-base")}>
              {r.team.name}
              {me && <span className="ml-2 font-mono text-[0.6em] font-normal text-muted-foreground uppercase">you</span>}
            </span>
            <span className={cn("relative text-right font-mono text-muted-foreground", large ? "text-xl" : "hidden")}>
              {r.done} {r.done === 1 ? "quest" : "quests"}
            </span>
            <span className={cn("relative w-20 text-right font-mono font-semibold tabular-nums", large ? "w-36 text-4xl" : "text-base")}>
              {r.xp.toLocaleString()}
              <span className="ml-1 text-[0.5em] text-muted-foreground">XP</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

export function howItWorks(minutes: number) {
  return [
    { icon: UsersIcon, title: "Find your crew", body: "When teams drop, your screen turns your crew's color. Find the people whose phones match." },
    { icon: MapPinIcon, title: "Pick your side quests", body: `${QUESTS.length} easy quests to do together, right around here. ${LEVEL[1]} ones are ${XP_BY_DIFFICULTY[1]} XP, ${LEVEL[2]} ${XP_BY_DIFFICULTY[2]}, ${LEVEL[3]} ${XP_BY_DIFFICULTY[3]}. You won't get to all of them.` },
    { icon: CameraIcon, title: "Prove it with a photo", body: "Each quest says what has to be in the shot. An AI referee checks every photo, and a pass gives the whole crew XP." },
    { icon: TimerIcon, title: "Bring everyone in", body: `${minutes} minutes. Solo quests let every crewmate chip in, and when everyone lands one your crew gets +${EVERYONE_BONUS}. Back in the room at 0:00.` },
  ]
}

export function playerName(players: Player[], id: string | null) {
  return players.find((p) => p.id === id)?.name
}
