import type { Member, Memory } from "@/lib/data"
import type { Award, Recap } from "@/lib/stats"

/** Everything the recap needs, resolved up front so slides render synchronously. */
export interface RecapData {
  crewName: string
  rangeLabel: string
  recap: Recap
  awards: Award[]
  memories: Memory[]
  me: Member
}

export const W = 1080
export const H = 1920
const INK = "#171719"
const PAPER = "#f8f6f0"
const CORAL = "#ff684a"
const LIME = "#e5ff65"
const LAVENDER = "#bdaaff"
const DISPLAY = '"Space Grotesk Variable", system-ui, sans-serif'
const MONO = '"IBM Plex Mono", ui-monospace, monospace'
const HAND = '"Permanent Marker", cursive'

export const SLIDE_COUNT = 7
const SLIDE_SECONDS = 2.4

export async function loadRecapFonts() {
  await Promise.all([
    document.fonts.load(`700 100px ${DISPLAY}`),
    document.fonts.load(`500 40px ${MONO}`),
    document.fonts.load(`40px ${HAND}`),
  ])
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

export async function loadPhotos(memories: Memory[]) {
  const withPhotos = memories.filter((m) => m.photo).slice(0, 4)
  return Promise.all(withPhotos.map((m) => loadImage(m.photo!)))
}

const ease = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3)

function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.save()
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(x, y - r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.quadraticCurveTo(x, y, x, y + r)
  ctx.quadraticCurveTo(x, y, x - r, y)
  ctx.quadraticCurveTo(x, y, x, y - r)
  ctx.fill()
  ctx.restore()
}

function logo(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, dot = CORAL) {
  ctx.font = `700 ${size}px ${DISPLAY}`
  ctx.fillStyle = color
  ctx.textBaseline = "alphabetic"
  ctx.textAlign = "left"
  const w = ctx.measureText("plore").width
  ctx.fillText("plore", x, y)
  ctx.fillStyle = dot
  ctx.beginPath()
  ctx.arc(x + w + size * 0.13, y - size * 0.1, size * 0.11, 0, Math.PI * 2)
  ctx.fill()
}

function bigText(ctx: CanvasRenderingContext2D, lines: string[], x: number, y: number, size: number, color: string, t: number) {
  ctx.font = `700 ${size}px ${DISPLAY}`
  ctx.fillStyle = color
  ctx.textAlign = "left"
  ctx.textBaseline = "alphabetic"
  lines.forEach((line, i) => {
    const k = ease(t * 2.2 - i * 0.25)
    ctx.globalAlpha = k
    ctx.fillText(line, x, y + i * size * 0.92 + (1 - k) * 60)
  })
  ctx.globalAlpha = 1
}

function mono(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "left") {
  ctx.font = `500 ${size}px ${MONO}`
  ctx.fillStyle = color
  ctx.textAlign = align
  ctx.letterSpacing = `${size * 0.25}px`
  ctx.fillText(text.toUpperCase(), x, y)
  ctx.letterSpacing = "0px"
}

function hand(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, angle: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.font = `${size}px ${HAND}`
  ctx.fillStyle = color
  ctx.textAlign = "left"
  text.split("\n").forEach((l, i) => ctx.fillText(l, 0, i * size * 1.1))
  ctx.restore()
}

function cover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const s = Math.max(w / img.width, h / img.height)
  const sw = w / s
  const sh = h / s
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h)
}

function statSlide(ctx: CanvasRenderingContext2D, bg: string, fg: string, value: string, label: string[], note: string, t: number) {
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)
  logo(ctx, 80, 160, 64, fg, bg === CORAL ? INK : CORAL)
  ctx.font = `700 ${value.length > 3 ? 360 : 460}px ${DISPLAY}`
  ctx.fillStyle = fg
  ctx.textAlign = "left"
  const k = ease(t * 2)
  ctx.globalAlpha = k
  ctx.fillText(value, 64, 1000 + (1 - k) * 80)
  ctx.globalAlpha = 1
  bigText(ctx, label, 80, 1180, 110, fg, Math.max(0, t - 0.1))
  hand(ctx, note, 80, 1640, 56, fg, -0.06)
  sparkle(ctx, 940, 300, 60 * ease(t * 3), fg)
}

/** Draws slide `index` at local time `t` (0..1). */
export function drawSlide(ctx: CanvasRenderingContext2D, data: RecapData, photos: HTMLImageElement[], index: number, t: number) {
  const { recap } = data
  ctx.letterSpacing = "0px"
  switch (index) {
    case 0: {
      const g = ctx.createRadialGradient(W / 2, 760, 40, W / 2, 760, 1100)
      g.addColorStop(0, "#ffb36b")
      g.addColorStop(0.25, CORAL)
      g.addColorStop(0.55, "#5a2a45")
      g.addColorStop(1, INK)
      ctx.fillStyle = g
      ctx.fillRect(0, 0, W, H)
      logo(ctx, 80, 180, 72, PAPER)
      mono(ctx, data.rangeLabel, 80, 260, 30, PAPER)
      bigText(ctx, ["YOUR", "SEASON", "WRAPPED."], 72, 1260, 190, PAPER, t)
      mono(ctx, data.crewName, 80, 1700, 36, PAPER)
      sparkle(ctx, 880, 1000, 70 * ease(t * 3), LIME)
      break
    }
    case 1:
      statSlide(ctx, CORAL, "#ffffff", `${recap.completed}`, ["CHALLENGES", "COMPLETED", "TOGETHER"], "same people.\nmore stories.", t)
      break
    case 2:
      statSlide(ctx, LAVENDER, INK, `${recap.places}`, ["NEW PLACES", "EXPLORED"], "new places.\nsame people.", t)
      break
    case 3:
      statSlide(ctx, LIME, INK, `${recap.hoursOutside}`, ["HOURS", "OUTSIDE"], "more quests.\nless scrolling.", t)
      break
    case 4: {
      ctx.fillStyle = PAPER
      ctx.fillRect(0, 0, W, H)
      logo(ctx, 80, 160, 64, INK)
      bigText(ctx, ["THE", "EVIDENCE."], 80, 330, 130, INK, t)
      const spots = [
        { x: 110, y: 640, r: -0.07 },
        { x: 560, y: 600, r: 0.05 },
        { x: 130, y: 1170, r: 0.04 },
        { x: 570, y: 1130, r: -0.05 },
      ]
      const tiles = photos.length ? photos : []
      spots.forEach((s, i) => {
        const k = ease(t * 2.5 - i * 0.2)
        if (k <= 0) return
        ctx.save()
        ctx.globalAlpha = k
        ctx.translate(s.x + 200, s.y + 240 + (1 - k) * 80)
        ctx.rotate(s.r)
        ctx.shadowColor = "rgba(0,0,0,0.25)"
        ctx.shadowBlur = 30
        ctx.fillStyle = "#ffffff"
        ctx.fillRect(-200, -240, 400, 480)
        ctx.shadowBlur = 0
        const img = tiles[i]
        if (img) cover(ctx, img, -180, -220, 360, 360)
        else {
          ctx.fillStyle = [CORAL, LAVENDER, LIME, INK][i]
          ctx.fillRect(-180, -220, 360, 360)
          sparkle(ctx, 0, -40, 60, i === 3 ? LIME : "#ffffff")
        }
        const m = data.memories[i]
        if (m) hand(ctx, (m.caption || m.title).slice(0, 18), -170, 200, 34, INK, 0)
        ctx.restore()
      })
      mono(ctx, `${recap.chaotic} chaotic memories`, 80, 1780, 34, INK)
      break
    }
    case 5: {
      ctx.fillStyle = INK
      ctx.fillRect(0, 0, W, H)
      logo(ctx, 80, 160, 64, PAPER)
      const mvp = data.awards[0]
      bigText(ctx, ["SEASON", "MVP"], 80, 420, 170, LIME, t)
      if (mvp) {
        const k = ease(t * 2 - 0.3)
        ctx.globalAlpha = k
        ctx.fillStyle = mvp.member.color
        ctx.beginPath()
        ctx.arc(W / 2, 900, 200, 0, Math.PI * 2)
        ctx.fill()
        ctx.font = `700 200px ${DISPLAY}`
        ctx.fillStyle = mvp.member.color === INK || mvp.member.color === CORAL ? "#ffffff" : INK
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillText(mvp.member.name.slice(0, 1).toUpperCase(), W / 2, 915)
        ctx.textBaseline = "alphabetic"
        ctx.font = `700 110px ${DISPLAY}`
        ctx.fillStyle = PAPER
        ctx.fillText(mvp.member.id === "me" ? "YOU." : mvp.member.name.toUpperCase(), W / 2, 1230)
        mono(ctx, mvp.value, W / 2, 1310, 36, LIME, "center")
        ctx.globalAlpha = 1
        data.awards.slice(1, 5).forEach((a, i) => {
          const y = 1480 + i * 90
          ctx.globalAlpha = ease(t * 2.5 - 0.6 - i * 0.15)
          ctx.font = `700 44px ${DISPLAY}`
          ctx.fillStyle = PAPER
          ctx.textAlign = "left"
          ctx.fillText(a.title, 80, y)
          ctx.textAlign = "right"
          ctx.fillStyle = LAVENDER
          ctx.fillText(a.member.id === "me" ? "You" : a.member.name, W - 80, y)
        })
        ctx.globalAlpha = 1
      }
      break
    }
    default:
      drawSummary(ctx, data, t)
  }
}

/** The static "YOUR SEASON" card from the brand board; doubles as the share image. */
export function drawSummary(ctx: CanvasRenderingContext2D, data: RecapData, t = 1) {
  const { recap } = data
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = CORAL
  ctx.fillRect(0, 0, W, 540)
  sparkle(ctx, 900, 200, 50, "#ffffff")
  logo(ctx, 80, 200, 80, "#ffffff", INK)
  mono(ctx, data.crewName, 80, 290, 30, "#ffffff")

  ctx.save()
  ctx.translate(W / 2, 1050)
  ctx.rotate(-0.035)
  ctx.shadowColor = "rgba(0,0,0,0.18)"
  ctx.shadowBlur = 50
  ctx.fillStyle = "#ffffff"
  ctx.fillRect(-440, -520, 880, 1040)
  ctx.shadowBlur = 0
  ctx.font = `700 150px ${DISPLAY}`
  ctx.fillStyle = INK
  ctx.textAlign = "left"
  ctx.fillText("YOUR", -380, -330)
  ctx.fillText("SEASON", -380, -190)
  sparkle(ctx, 300, -420, 36, CORAL)
  mono(ctx, data.rangeLabel, -380, -110, 26, "#6f6c66")
  const rows: [string, string][] = [
    [`${recap.completed}`, "Challenges completed"],
    [`${recap.places}`, "New places explored"],
    [`${recap.hoursOutside}`, "Hours outside"],
    [recap.chaotic ? `${recap.chaotic}` : "∞", "Chaotic memories"],
  ]
  rows.forEach(([v, l], i) => {
    const y = -10 + i * 120
    ctx.globalAlpha = ease(t * 3 - i * 0.2)
    ctx.strokeStyle = "#e7e3d9"
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(-380, y - 70)
    ctx.lineTo(380, y - 70)
    ctx.stroke()
    ctx.font = `600 64px ${MONO}`
    ctx.fillStyle = INK
    ctx.textAlign = "left"
    ctx.fillText(v, -380, y + 10)
    mono(ctx, l, -170, y, 28, INK)
  })
  ctx.globalAlpha = 1
  ctx.restore()

  ctx.save()
  ctx.translate(640, 1640)
  ctx.rotate(-0.12)
  ctx.fillStyle = LIME
  ctx.shadowColor = "rgba(0,0,0,0.2)"
  ctx.shadowBlur = 24
  ctx.fillRect(0, 0, 340, 220)
  ctx.restore()
  hand(ctx, "do it\nfor the\nstory.", 680, 1700, 52, INK, -0.12)
  mono(ctx, "Life is better when you play.", 80, 1840, 26, INK)
}

export async function renderShareCard(data: RecapData) {
  await loadRecapFonts()
  const canvas = document.createElement("canvas")
  canvas.width = W
  canvas.height = H
  drawSummary(canvas.getContext("2d")!, data)
  return new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), "image/png"))
}

function pickMime() {
  const options = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"]
  return options.find((m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m))
}

export function canRecordVideo() {
  return !!pickMime() && "captureStream" in HTMLCanvasElement.prototype
}

/** Plays every slide onto a canvas and records it. Resolves with the finished clip. */
export async function recordRecapVideo(data: RecapData, onProgress?: (p: number) => void) {
  const mimeType = pickMime()
  if (!mimeType) throw new Error("Video recording isn't supported in this browser.")
  await loadRecapFonts()
  const photos = await loadPhotos(data.memories)
  const canvas = document.createElement("canvas")
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext("2d")!
  const stream = canvas.captureStream(30)
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6_000_000 })
  const chunks: Blob[] = []
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data)
  const done = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType.split(";")[0] }))
  })

  const total = SLIDE_COUNT * SLIDE_SECONDS * 1000
  drawSlide(ctx, data, photos, 0, 0)
  recorder.start()
  const started = performance.now()
  await new Promise<void>((resolve) => {
    const frame = () => {
      const elapsed = performance.now() - started
      if (elapsed >= total) return resolve()
      const index = Math.floor(elapsed / (SLIDE_SECONDS * 1000))
      const local = (elapsed % (SLIDE_SECONDS * 1000)) / (SLIDE_SECONDS * 1000)
      drawSlide(ctx, data, photos, index, local)
      onProgress?.(elapsed / total)
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  })
  recorder.stop()
  stream.getTracks().forEach((t) => t.stop())
  return { blob: await done, ext: mimeType.startsWith("video/mp4") ? "mp4" : "webm" }
}
