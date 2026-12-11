import { useEffect, useState, type RefObject } from "react"

import { cn } from "@/lib/utils"
import { AppMark } from "@/components/brand"
import { FRAME_H, FRAME_W, SCREEN_H, SCREEN_W, STATUS_H } from "@/preview/phone-size"

/**
 * Composites the background colors stacked at a point, so translucent overlays tint correctly.
 * Only surfaces spanning the full screen width count (page, headers, overlays), so a card
 * or pill scrolling under the status bar doesn't recolor it.
 */
function colorAt(doc: Document, x: number, y: number) {
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!
  const layers: string[] = []
  const full = doc.documentElement.clientWidth - 4
  for (const el of doc.elementsFromPoint(x, y)) {
    if (el.getBoundingClientRect().width < full) continue
    const bg = getComputedStyle(el).backgroundColor
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 1, 1)
    const alpha = ctx.getImageData(0, 0, 1, 1).data[3]
    if (alpha === 0) continue
    layers.push(bg)
    if (alpha === 255) break
  }
  ctx.fillStyle = "#ffffff"
  ctx.fillRect(0, 0, 1, 1)
  for (const bg of layers.reverse()) {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 1, 1)
  }
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
  return { color: `rgb(${r}, ${g}, ${b})`, light: 0.299 * r + 0.587 * g + 0.114 * b > 150 }
}

function StatusBar({ light }: { light: boolean }) {
  const fg = light ? "#171719" : "#ffffff"
  return (
    <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-9 pt-1" style={{ height: STATUS_H, color: fg }}>
      <span className="w-14 text-center text-[17px] font-semibold tracking-tight" style={{ fontFamily: "-apple-system, system-ui, sans-serif" }}>
        9:41
      </span>
      <span className="absolute top-2.75 left-1/2 h-8.75 w-31 -translate-x-1/2 rounded-full bg-black" />
      <span className="flex items-center gap-1.5">
        <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor" aria-hidden>
          <rect x="0" y="8" width="3" height="4" rx="1" />
          <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
          <rect x="10" y="3" width="3" height="9" rx="1" />
          <rect x="15" y="0" width="3" height="12" rx="1" />
        </svg>
        <svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor" aria-hidden>
          <path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.2A10.3 10.3 0 0 0 8 .5C5.2.5 2.7 1.6.8 3.4L2 4.6a8.6 8.6 0 0 1 6-2.4Zm0 3.4c1.4 0 2.6.5 3.6 1.4l1.2-1.2A6.9 6.9 0 0 0 8 3.9c-1.8 0-3.5.7-4.8 1.9L4.4 7c1-.9 2.2-1.4 3.6-1.4Zm0 3.4c-.5 0-1 .2-1.3.5L8 10.8l1.3-1.3c-.3-.3-.8-.5-1.3-.5Z" />
        </svg>
        <svg width="27" height="13" viewBox="0 0 27 13" fill="none" aria-hidden>
          <rect x="0.5" y="0.5" width="23" height="12" rx="3.5" stroke="currentColor" opacity="0.4" />
          <rect x="2" y="2" width="20" height="9" rx="2" fill="currentColor" />
          <path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2Z" fill="currentColor" opacity="0.4" />
        </svg>
      </span>
    </div>
  )
}

interface PhoneFrameProps {
  frameRef: RefObject<HTMLIFrameElement | null>
  /** Change it to reload the app inside. */
  frameKey: number
  loading?: boolean
  scale: number
  src?: string
}

/** The iPhone the app runs inside: bezel, dynamic island, status bar that matches the app's own top color. */
export function PhoneFrame({ frameRef, frameKey, loading, scale, src = "/" }: PhoneFrameProps) {
  const [bar, setBar] = useState({ color: "#f8f6f0", light: true })

  // Keep the status bar the same color as whatever the app is showing at the top.
  useEffect(() => {
    let pending: string | null = null
    const id = setInterval(() => {
      const d = frameRef.current?.contentDocument
      if (!d?.body) return
      const next = colorAt(d, SCREEN_W / 2, 1)
      // Two matching readings in a row, so mid-scroll flashes never reach the bar.
      if (next.color !== pending) {
        pending = next.color
        return
      }
      setBar((prev) => (prev.color === next.color ? prev : next))
    }, 120)
    return () => clearInterval(id)
  }, [frameRef])

  return (
    <div style={{ width: FRAME_W * scale, height: FRAME_H * scale }}>
      <div
        className="relative rounded-[64px] bg-ink p-3 shadow-[0_40px_80px_-30px_rgba(23,23,25,0.45),0_0_0_1px_rgba(23,23,25,0.9),inset_0_0_0_2px_#3a3a3f]"
        style={{ width: FRAME_W, height: FRAME_H, transform: `scale(${scale})`, transformOrigin: "top left" }}
      >
        <div className="relative h-full overflow-hidden rounded-[52px]" style={{ background: bar.color }}>
          <StatusBar light={bar.light} />
          {loading ? (
            <div className="absolute inset-x-0 bottom-0 grid place-items-center bg-paper" style={{ top: STATUS_H }}>
              <AppMark className="size-16 animate-pulse" />
            </div>
          ) : (
            <iframe
              key={frameKey}
              ref={frameRef}
              src={src}
              aria-label="plore app"
              allow="camera; clipboard-write; web-share"
              className="absolute left-0 border-0"
              style={{ top: STATUS_H, width: SCREEN_W, height: SCREEN_H - STATUS_H }}
              onLoad={(e) => {
                // iPhones overlay their scrollbar; a desktop one would steal width from the app.
                const d = e.currentTarget.contentDocument
                if (!d) return
                const style = d.createElement("style")
                style.textContent = "html{scrollbar-width:none}html::-webkit-scrollbar{display:none}"
                d.head.appendChild(style)
              }}
            />
          )}
          <div
            className={cn(
              "pointer-events-none absolute bottom-2 left-1/2 h-1.25 w-33.5 -translate-x-1/2 rounded-full",
              bar.light ? "bg-ink/80" : "bg-white/80",
            )}
          />
        </div>
      </div>
    </div>
  )
}
