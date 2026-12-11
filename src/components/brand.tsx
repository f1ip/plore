import { cn } from "@/lib/utils"
import { MODES, type Member, type Mode } from "@/lib/data"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

export function Sparkle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("inline-block size-4 fill-current", className)}>
      <path d="M12 0c.6 6.2 5.8 11.4 12 12-6.2.6-11.4 5.8-12 12-.6-6.2-5.8-11.4-12-12C6.2 11.4 11.4 6.2 12 0Z" />
    </svg>
  )
}

export function Logo({ className, dotClassName }: { className?: string; dotClassName?: string }) {
  return (
    <span className={cn("font-display inline-flex items-baseline text-2xl", className)} aria-label="plore">
      plore
      <span className={cn("ml-[0.04em] inline-block size-[0.22em] rounded-full bg-coral", dotClassName)} />
    </span>
  )
}

export function AppMark({ className }: { className?: string }) {
  return (
    <span className={cn("relative inline-grid size-12 place-items-center rounded-[28%] bg-coral text-white", className)}>
      <svg viewBox="0 0 48 48" className="size-[62%]" aria-hidden>
        <path
          d="M12 40V16c0-5 4-9 9-9h6c6.6 0 11 4.6 11 10.5S33.6 28 27 28h-6v12"
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <Sparkle className="absolute -top-[6%] -right-[6%] size-[34%] text-white drop-shadow-sm" />
    </span>
  )
}

function textOn(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
  return lum > 0.6 ? "#171719" : "#ffffff"
}

export function MemberAvatar({
  member,
  className,
  ring,
}: {
  member: Member
  className?: string
  ring?: boolean
}) {
  return (
    <Avatar className={cn("size-9 outline outline-foreground/10", ring && "ring-2 ring-background", className)}>
      {member.photo && <AvatarImage src={member.photo} alt={member.name} className="object-cover" />}
      <AvatarFallback
        className="font-heading text-[0.8em] font-bold"
        style={{ background: member.color, color: textOn(member.color) }}
      >
        {member.name.slice(0, 1).toUpperCase()}
      </AvatarFallback>
    </Avatar>
  )
}

export function AvatarStack({ members, max = 4, className }: { members: Member[]; max?: number; className?: string }) {
  const shown = members.slice(0, max)
  return (
    <div className={cn("flex -space-x-1.5", className)}>
      {shown.map((m) => (
        <MemberAvatar key={m.id} member={m} ring className="size-6 text-[10px] ring-card" />
      ))}
      {members.length > max && (
        <span className="grid size-6 place-items-center rounded-full bg-muted text-[10px] font-semibold ring-2 ring-card">
          +{members.length - max}
        </span>
      )}
    </div>
  )
}

export function ModeTile({ mode, className }: { mode: Mode; className?: string }) {
  const { icon: Icon, tile } = MODES[mode]
  return (
    <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", tile, className)}>
      <Icon className="size-5" />
    </span>
  )
}

export function StickyNote({
  children,
  className,
  tilt = -3,
}: {
  children: React.ReactNode
  className?: string
  tilt?: number
}) {
  return (
    <div
      className={cn("bg-lime px-4 py-3 font-hand text-ink shadow-[0_8px_20px_-8px_rgba(0,0,0,0.35)]", className)}
      style={{ transform: `rotate(${tilt}deg)` }}
    >
      {children}
    </div>
  )
}

export function Scribble({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 20" className={cn("h-3 w-12", className)} aria-hidden>
      <path
        d="M2 16 L40 3 L10 18 L58 6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

const PLACEHOLDER_BG: Record<Mode, string> = {
  social: "linear-gradient(160deg,#ff9a7a 0%,#ff684a 55%,#7a2c1d 100%)",
  academic: "linear-gradient(160deg,#d9cfff 0%,#bdaaff 50%,#3d2f73 100%)",
  health: "linear-gradient(160deg,#f3ffb3 0%,#c7e04a 50%,#3f4a12 100%)",
  wildcard: "linear-gradient(160deg,#ffb36b 0%,#ff684a 40%,#2a1a2e 100%)",
}

export function MemoryImage({ photo, mode, className }: { photo?: string; mode: Mode; className?: string }) {
  const Icon = MODES[mode].icon
  if (photo) return <img src={photo} alt="" className={cn("size-full object-cover", className)} />
  return (
    <div className={cn("grid size-full place-items-center text-white/85", className)} style={{ background: PLACEHOLDER_BG[mode] }}>
      <Icon className="size-1/4" strokeWidth={1.5} />
    </div>
  )
}
