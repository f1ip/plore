import { useState } from "react"
import { MapPinIcon, Share2Icon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { MODE_ORDER, MODES, type Memory, type Mode } from "@/lib/data"
import { shareImage } from "@/lib/share"
import { useStore } from "@/lib/store"
import { useUi } from "@/lib/ui"
import { AvatarStack, MemoryImage, ModeTile, StickyNote } from "@/components/brand"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

const TILTS = [-2.5, 1.5, -1, 2.5, -1.5, 1]

export function Memories() {
  const memories = useStore((s) => s.memories)
  const setUi = useUi((s) => s.set)
  const [filter, setFilter] = useState<"all" | Mode>("all")
  const [openId, setOpenId] = useState<string | null>(null)
  const shown = memories.filter((m) => filter === "all" || m.mode === filter)
  const open = memories.find((m) => m.id === openId)

  return (
    <div className="pt-5 pb-28">
      <div className="flex items-end justify-between px-5">
        <div>
          <p className="font-mono text-[11px] tracking-widest text-muted-foreground uppercase">{memories.length} saved</p>
          <h1 className="font-display mt-1 text-4xl uppercase">Memories</h1>
        </div>
        {memories.length > 0 && (
          <Button variant="outline" className="rounded-full" onClick={() => setUi({ recapOpen: true })}>
            Play recap
          </Button>
        )}
      </div>

      <ToggleGroup
        type="single"
        value={filter}
        onValueChange={(v) => v && setFilter(v as "all" | Mode)}
        className="no-scrollbar mt-6 w-full justify-start overflow-x-auto px-5"
      >
        {(["all", ...MODE_ORDER] as const).map((f) => (
          <ToggleGroupItem
            key={f}
            value={f}
            className="h-8 shrink-0 rounded-full bg-muted px-4 text-xs font-medium data-[state=on]:bg-ink data-[state=on]:text-paper dark:data-[state=on]:bg-paper dark:data-[state=on]:text-ink"
          >
            {f === "all" ? "All" : MODES[f].label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      {shown.length ? (
        <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-7 px-5">
          {shown.map((m, i) => (
            <button
              key={m.id}
              onClick={() => setOpenId(m.id)}
              className="bg-white p-2 pb-3 text-left text-ink shadow-[0_6px_18px_-8px_rgba(0,0,0,0.35)] transition-transform active:scale-95"
              style={{ transform: `rotate(${TILTS[i % TILTS.length]}deg)` }}
            >
              <div className="aspect-square overflow-hidden">
                <MemoryImage photo={m.photo} mode={m.mode} />
              </div>
              <p className="mt-2 line-clamp-2 font-hand text-[15px] leading-tight">{m.caption || m.title}</p>
              <p className="mt-1 font-mono text-[10px] text-ink/50 uppercase">
                {new Date(m.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
              </p>
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-16 flex flex-col items-center px-10 text-center">
          <StickyNote className="text-2xl leading-tight">
            no memories
            <br />
            yet. go make
            <br />
            some.
          </StickyNote>
          <p className="mt-8 text-sm text-muted-foreground">Every challenge you finish lands here, forever. Photos, captions, who was there.</p>
          <Button className="mt-5 rounded-full" onClick={() => setUi({ tab: "home" })}>See this week's challenges</Button>
        </div>
      )}

      <MemoryDialog memory={open} onClose={() => setOpenId(null)} />
    </div>
  )
}

function MemoryDialog({ memory, onClose }: { memory?: Memory; onClose: () => void }) {
  const members = useStore((s) => s.members)
  const deleteMemory = useStore((s) => s.deleteMemory)
  const [confirm, setConfirm] = useState(false)
  if (!memory) return <Dialog open={false} />
  const who = members.filter((m) => memory.memberIds.includes(m.id))

  const share = async () => {
    const result = await shareImage({
      dataUrl: memory.photo,
      filename: "plore-memory.jpg",
      title: memory.title,
      text: `${memory.caption || memory.title} · +${memory.xp} XP on plore`,
    })
    if (result === "downloaded") toast.success("Saved to your device")
    if (result === "copied") toast.success("Copied to clipboard")
  }

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) {
          setConfirm(false)
          onClose()
        }
      }}
    >
      <DialogContent className="max-w-[calc(100%-2rem)] gap-0 overflow-hidden p-0 sm:max-w-sm">
        <div className="aspect-[4/5] bg-muted">
          <MemoryImage photo={memory.photo} mode={memory.mode} />
        </div>
        <div className="p-5">
          <div className="flex items-start gap-3">
            <ModeTile mode={memory.mode} className="size-9" />
            <div className="flex-1">
              <DialogTitle className="font-heading text-lg leading-tight font-bold">{memory.title}</DialogTitle>
              <DialogDescription className="mt-0.5">
                {new Date(memory.at).toLocaleDateString(undefined, { weekday: "short", month: "long", day: "numeric", year: "numeric" })}
              </DialogDescription>
            </div>
            <Badge className="bg-coral font-mono text-white">+{memory.xp}</Badge>
          </div>
          {memory.caption && <p className="mt-4 font-hand text-xl leading-snug">"{memory.caption}"</p>}
          <div className="mt-4 flex items-center gap-3 text-sm text-muted-foreground">
            <AvatarStack members={who} />
            <span className="truncate">{who.map((m) => (m.id === "me" ? "You" : m.name)).join(", ")}</span>
          </div>
          {memory.place && (
            <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPinIcon className="size-4" /> {memory.place}
            </p>
          )}
          <div className="mt-5 flex gap-2">
            <Button className="flex-1 rounded-full" onClick={share}>
              <Share2Icon data-icon="inline-start" /> Share
            </Button>
            <Button
              variant={confirm ? "destructive" : "outline"}
              className="rounded-full"
              aria-label="Delete memory"
              onClick={() => {
                if (!confirm) return setConfirm(true)
                deleteMemory(memory.id)
                setConfirm(false)
                onClose()
              }}
            >
              <Trash2Icon />
              {confirm && "Delete?"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
