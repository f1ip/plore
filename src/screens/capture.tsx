import { useEffect, useRef, useState } from "react"
import { ArrowLeftIcon, ImageIcon, MapPinIcon, RefreshCwIcon, XIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { useStore } from "@/lib/store"
import { useUi } from "@/lib/ui"
import { MemberAvatar, MemoryImage, ModeTile, Sparkle } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

const MAX_SIDE = 1280

// mediaDevices is missing on insecure origins (e.g. plain-HTTP LAN testing), despite the DOM typings.
const hasCamera = () => typeof navigator.mediaDevices?.getUserMedia === "function"

function compress(source: CanvasImageSource, w: number, h: number, mirror = false) {
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h))
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  const ctx = canvas.getContext("2d")!
  if (mirror) {
    ctx.translate(canvas.width, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL("image/jpeg", 0.82)
}

async function fileToDataUrl(file: File) {
  const bitmap = await createImageBitmap(file)
  return compress(bitmap, bitmap.width, bitmap.height)
}

export function Capture() {
  const capture = useUi((s) => s.capture)!
  const setUi = useUi((s) => s.set)
  const week = useStore((s) => s.week)!
  const challenge = week.challenges.find((c) => c.id === capture.challengeId)
  const [photo, setPhoto] = useState<string | undefined>()
  const [phase, setPhase] = useState<"camera" | "details">(capture.withCamera ? "camera" : "details")

  const close = () => setUi({ capture: null })
  if (!challenge) return null

  const done = week.challenges.filter((c) => c.completedAt).length

  return (
    <div className="dark fixed inset-0 z-55 mx-auto flex max-w-md flex-col bg-ink text-paper">
      {phase === "camera" ? (
        <Camera
          counter={`${done}/${week.challenges.length}`}
          onClose={close}
          onShot={(p) => {
            setPhoto(p)
            setPhase("details")
          }}
          onSkip={() => setPhase("details")}
          card={
            <div className="rounded-2xl bg-ink/80 p-4 backdrop-blur-md">
              <ModeTile mode={challenge.mode} className="mb-2 size-8 rounded-lg" />
              <p className="font-heading text-lg leading-tight font-bold">{challenge.title}</p>
              <p className="mt-1 font-mono text-sm font-semibold text-coral">+{challenge.xp} XP</p>
            </div>
          }
        />
      ) : (
        <Details
          challengeId={challenge.id}
          photo={photo}
          onBack={capture.withCamera ? () => setPhase("camera") : close}
          onRetake={() => setPhase("camera")}
          onDone={(xp, title) => setUi({ capture: null, celebrate: { xp, title } })}
        />
      )}
    </div>
  )
}

function Camera({
  counter,
  card,
  onClose,
  onShot,
  onSkip,
}: {
  counter: string
  card: React.ReactNode
  onClose: () => void
  onShot: (dataUrl: string) => void
  onSkip: () => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [facing, setFacing] = useState<"environment" | "user">("environment")
  const [error, setError] = useState<string | null>(() =>
    hasCamera() ? null : "This browser can't open the camera.",
  )
  const [flash, setFlash] = useState(false)

  useEffect(() => {
    let stream: MediaStream | undefined
    let cancelled = false
    if (!hasCamera()) return
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop())
        stream = s
        setError(null)
        if (videoRef.current) videoRef.current.srcObject = s
      })
      .catch(() => setError("Camera access is off. You can still upload from your gallery."))
    return () => {
      cancelled = true
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [facing])

  const shoot = () => {
    const v = videoRef.current
    if (!v || !v.videoWidth) return
    setFlash(true)
    setTimeout(() => setFlash(false), 150)
    onShot(compress(v, v.videoWidth, v.videoHeight, facing === "user"))
  }

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={cn("absolute inset-0 size-full object-cover", facing === "user" && "-scale-x-100", error && "hidden")}
      />
      {error && (
        <div className="absolute inset-0 grid place-items-center bg-gradient-to-b from-[#2a1a2e] to-ink p-8 text-center">
          <div>
            <ImageIcon className="mx-auto mb-3 size-10 text-paper/60" />
            <p className="text-paper/80">{error}</p>
            <Button className="mt-5 rounded-full" onClick={() => fileRef.current?.click()}>Upload a photo</Button>
            <Button variant="link" className="mt-1 block w-full text-paper/70" onClick={onSkip}>Skip the photo</Button>
          </div>
        </div>
      )}
      <div className={cn("pointer-events-none absolute inset-0 bg-white transition-opacity", flash ? "opacity-80" : "opacity-0")} />

      <div className="relative z-10 flex items-center justify-between p-5">
        <Button variant="ghost" size="icon-lg" className="rounded-full bg-black/30 text-white hover:bg-black/50" onClick={onClose} aria-label="Close">
          <XIcon />
        </Button>
        <span className="rounded-full bg-black/30 px-3 py-1 font-mono text-sm">{counter}</span>
      </div>

      <div className="relative z-10 mt-auto px-5">{card}</div>

      <div className="relative z-10 flex items-center justify-between px-10 pt-6 pb-safe">
        <Button variant="ghost" size="icon-lg" className="rounded-full text-white hover:bg-white/10" aria-label="Choose from gallery" onClick={() => fileRef.current?.click()}>
          <ImageIcon className="size-6" />
        </Button>
        <button
          aria-label="Take photo"
          disabled={!!error}
          onClick={shoot}
          className="mb-2 grid size-20 place-items-center rounded-full border-4 border-white transition-transform active:scale-90 disabled:opacity-40"
        >
          <span className="size-16 rounded-full bg-white" />
        </button>
        <Button
          variant="ghost"
          size="icon-lg"
          className="rounded-full text-white hover:bg-white/10"
          aria-label="Flip camera"
          disabled={!!error}
          onClick={() => setFacing(facing === "user" ? "environment" : "user")}
        >
          <RefreshCwIcon className="size-6" />
        </Button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0]
          if (file) onShot(await fileToDataUrl(file))
        }}
      />
    </div>
  )
}

function Details({
  challengeId,
  photo,
  onBack,
  onRetake,
  onDone,
}: {
  challengeId: string
  photo?: string
  onBack: () => void
  onRetake: () => void
  onDone: (xp: number, title: string) => void
}) {
  const challenge = useStore((s) => s.week!.challenges.find((c) => c.id === challengeId))!
  const members = useStore((s) => s.members)
  const completeChallenge = useStore((s) => s.completeChallenge)
  const friends = members.filter((m) => m.id !== "me")
  const [caption, setCaption] = useState("")
  const [place, setPlace] = useState("")
  const [tagged, setTagged] = useState<string[]>(challenge.together ? friends.map((f) => f.id) : [])

  const post = () => {
    const memory = completeChallenge(challenge.id, { photo, caption, place, memberIds: tagged })
    if (memory) onDone(challenge.xp, challenge.title)
  }

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-background text-foreground">
      <header className="flex items-center gap-2 p-4">
        <Button variant="ghost" size="icon-lg" className="rounded-full" onClick={onBack} aria-label="Back">
          <ArrowLeftIcon />
        </Button>
        <h2 className="font-heading text-lg font-bold">Save the memory</h2>
      </header>

      <div className="px-5">
        <div className="mx-auto w-3/4 rotate-[-2deg] bg-paper p-2.5 pb-10 shadow-xl">
          <div className="aspect-[4/5] overflow-hidden">
            <MemoryImage photo={photo} mode={challenge.mode} />
          </div>
          <p className="mt-2 truncate font-hand text-lg text-ink">{caption || challenge.title}</p>
        </div>
        {challenge.photo && (
          <div className="mt-3 text-center">
            <Button variant="link" size="sm" onClick={onRetake}>{photo ? "Retake" : "Add a photo"}</Button>
          </div>
        )}

        <div className="mt-4 grid gap-5">
          <div className="grid gap-2">
            <Label htmlFor="caption">Caption</Label>
            <Textarea id="caption" placeholder="the group chat will never recover" value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={140} />
          </div>
          {challenge.newPlace && (
            <div className="grid gap-2">
              <Label htmlFor="place">Where'd you end up?</Label>
              <div className="relative">
                <MapPinIcon className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input id="place" className="h-10 pl-9" placeholder="Venice Beach" value={place} onChange={(e) => setPlace(e.target.value)} />
              </div>
            </div>
          )}
          {friends.length > 0 && (
            <div className="grid gap-2">
              <Label>Who was there? <span className="font-normal text-muted-foreground">They earn XP too.</span></Label>
              <div className="flex flex-wrap gap-2">
                {friends.map((f) => {
                  const on = tagged.includes(f.id)
                  return (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setTagged(on ? tagged.filter((x) => x !== f.id) : [...tagged, f.id])}
                      className={cn(
                        "flex items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-sm transition-colors",
                        on ? "border-ink bg-ink text-paper dark:border-paper dark:bg-paper dark:text-ink" : "bg-card",
                      )}
                    >
                      <MemberAvatar member={f} className="size-6 text-xs" />
                      {f.name}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-auto px-5 pt-6 pb-safe">
        <Button size="lg" className="h-12 w-full rounded-full text-base font-semibold" onClick={post}>
          Post to Memories · +{challenge.xp} XP <Sparkle data-icon="inline-end" />
        </Button>
      </div>
    </div>
  )
}
