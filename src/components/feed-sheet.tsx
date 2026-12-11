import { useEffect, useMemo } from "react"

import { relativeTime } from "@/lib/generate"
import { useStore } from "@/lib/store"
import { MemberAvatar, ModeTile } from "@/components/brand"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"

export function FeedSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const events = useStore((s) => s.events)
  const members = useStore((s) => s.members)
  const feedSeenAt = useStore((s) => s.feedSeenAt)
  const markFeedSeen = useStore((s) => s.markFeedSeen)

  // Snapshot "last seen" when the sheet opens so new items stay highlighted while it's open.
  const seenAt = useMemo(() => (open ? feedSeenAt : null), [open]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (open) markFeedSeen()
  }, [open, markFeedSeen])

  const byId = new Map(members.map((m) => [m.id, m]))
  const recent = [...events].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 60)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-[90%] gap-0 p-0 sm:max-w-sm">
        <SheetHeader className="border-b">
          <SheetTitle className="font-heading text-xl font-bold">Crew activity</SheetTitle>
          <SheetDescription>What everyone's been up to.</SheetDescription>
        </SheetHeader>
        <ScrollArea className="min-h-0 flex-1">
          <ul className="divide-y">
            {recent.map((e) => {
              const m = byId.get(e.memberId)
              if (!m) return null
              const fresh = e.memberId !== "me" && (!seenAt || e.at > seenAt)
              return (
                <li key={e.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="relative">
                    <MemberAvatar member={m} />
                    <ModeTile mode={e.mode} className="absolute -right-1.5 -bottom-1.5 size-5 rounded-md ring-2 ring-background [&_svg]:size-3" />
                  </div>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="leading-snug">
                      <span className="font-semibold">{m.id === "me" ? "You" : m.name}</span> finished{" "}
                      <span className="font-medium">{e.title}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-mono text-coral">+{e.xp} XP</span> · {relativeTime(e.at)}
                    </p>
                  </div>
                  {fresh && <span className="size-2 rounded-full bg-coral" />}
                </li>
              )
            })}
            {!recent.length && <li className="p-8 text-center text-sm text-muted-foreground">Nothing yet. Go make some noise.</li>}
          </ul>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  )
}
