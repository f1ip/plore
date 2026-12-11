import { useEffect, useRef, useState } from "react"
import { BookHeartIcon, DownloadIcon, Loader2Icon, LockIcon, Share2Icon, XIcon } from "lucide-react"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import {
  H,
  SLIDE_COUNT,
  W,
  canRecordVideo,
  drawSlide,
  loadPhotos,
  loadRecapFonts,
  recordRecapVideo,
  renderShareCard,
} from "@/lib/recap-render"
import { download, shareImage } from "@/lib/share"
import { useStore } from "@/lib/store"
import { useRecapData } from "@/lib/use-recap-data"
import { useUi } from "@/lib/ui"
import { Button } from "@/components/ui/button"

const SLIDE_MS = 4200
const SUMMARIES = [
  "Intro: your season, wrapped.",
  "Challenges completed together.",
  "New places explored.",
  "Hours spent outside.",
  "Photos from your top memories.",
  "Season MVP and awards.",
  "Your season summary card.",
]

export function RecapPlayer() {
  const setUi = useUi((s) => s.set)
  const pro = useStore((s) => s.pro)
  const data = useRecapData()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [ready, setReady] = useState(false)
  const [exporting, setExporting] = useState<number | null>(null)
  const photosRef = useRef<HTMLImageElement[]>([])
  const last = index === SLIDE_COUNT - 1

  useEffect(() => {
    if (!data) return
    Promise.all([loadRecapFonts(), loadPhotos(data.memories)]).then(([, photos]) => {
      photosRef.current = photos
      setReady(true)
    })
  }, [data])

  // Animate the current slide, then advance.
  useEffect(() => {
    if (!ready || !data) return
    const ctx = canvasRef.current?.getContext("2d")
    if (!ctx) return
    let raf = 0
    const started = performance.now()
    const frame = () => {
      const t = Math.min(1, (performance.now() - started) / (SLIDE_MS * 0.55))
      drawSlide(ctx, data, photosRef.current, index, t)
      if (t < 1) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    const timer = !paused && !last ? setTimeout(() => setIndex((i) => i + 1), SLIDE_MS) : undefined
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(timer)
    }
  }, [ready, data, index, paused, last])

  if (!data) return null
  const close = () => setUi({ recapOpen: false })

  const shareCard = async () => {
    const blob = await renderShareCard(data)
    const res = await shareImage({
      blob,
      filename: "plore-season.png",
      title: "Our season on plore",
      text: `${data.recap.completed} challenges. ${data.recap.places} new places. ${data.recap.hoursOutside} hours outside. Life is better when you play.`,
    })
    if (res === "downloaded") toast.success("Season card saved")
  }

  const exportVideo = async () => {
    if (!pro) return setUi({ premiumOpen: true })
    if (!canRecordVideo()) return toast.error("This browser can't record video. Try Chrome or Safari.")
    setExporting(0)
    try {
      const { blob, ext } = await recordRecapVideo(data, setExporting)
      download(blob, `plore-recap.${ext}`)
      toast.success("Recap video saved")
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setExporting(null)
    }
  }

  return (
    <div className="dark fixed inset-0 z-50 flex flex-col items-center bg-ink text-paper">
      <div className="relative flex w-full max-w-md flex-1 flex-col">
        <div className="absolute inset-x-0 top-0 z-20 flex gap-1 px-3 pt-3">
          {Array.from({ length: SLIDE_COUNT }, (_, i) => (
            <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-paper/25">
              <span
                className={cn("block h-full origin-left bg-paper", i < index ? "scale-x-100" : "scale-x-0")}
                style={
                  i === index && ready
                    ? { animation: `story-progress ${SLIDE_MS}ms linear forwards`, animationPlayState: paused ? "paused" : "running" }
                    : undefined
                }
              />
            </span>
          ))}
        </div>
        <Button
          variant="ghost"
          size="icon-lg"
          className="absolute top-6 right-3 z-20 rounded-full bg-black/25 text-white hover:bg-black/40"
          onClick={close}
          aria-label="Close recap"
        >
          <XIcon />
        </Button>

        <div className="relative flex-1 overflow-hidden">
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            role="img"
            aria-label={SUMMARIES[index]}
            className="absolute inset-0 size-full object-contain"
          />
          {!ready && <Loader2Icon className="absolute inset-0 m-auto size-8 animate-spin" />}
          <button
            aria-label="Previous slide"
            className="absolute inset-y-0 left-0 w-1/3"
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            onPointerDown={() => setPaused(true)}
            onPointerUp={() => setPaused(false)}
            onPointerLeave={() => setPaused(false)}
          />
          {!last && (
            <button
              aria-label="Next slide"
              className="absolute inset-y-0 right-0 w-2/3"
              onClick={() => setIndex((i) => Math.min(SLIDE_COUNT - 1, i + 1))}
              onPointerDown={() => setPaused(true)}
              onPointerUp={() => setPaused(false)}
              onPointerLeave={() => setPaused(false)}
            />
          )}
        </div>

        {last && (
          <div className="z-20 flex flex-col gap-2 bg-ink px-5 pt-4 pb-safe">
            <Button size="lg" className="h-12 rounded-full text-base font-semibold" onClick={shareCard}>
              <Share2Icon data-icon="inline-start" /> Share season card
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                className="h-11 rounded-full border-paper/30 bg-transparent text-paper dark:bg-transparent"
                disabled={exporting !== null}
                onClick={exportVideo}
              >
                {exporting !== null ? (
                  <>
                    <Loader2Icon className="animate-spin" data-icon="inline-start" /> {Math.round(exporting * 100)}%
                  </>
                ) : (
                  <>
                    {pro ? <DownloadIcon data-icon="inline-start" /> : <LockIcon data-icon="inline-start" />} Recap video
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                className="h-11 rounded-full border-paper/30 bg-transparent text-paper dark:bg-transparent"
                onClick={() => setUi({ premiumOpen: true })}
              >
                <BookHeartIcon data-icon="inline-start" /> Memory book
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
