import { useEffect, useRef, useState } from "react"

const reduceMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

/**
 * Eases a number from its previous value to `target`, starting from `from` on first render.
 * Progress bars and XP counters use it so changes read as motion, not jumps.
 */
export function useCountUp(target: number, duration = 900, from = 0) {
  const [value, setValue] = useState(from)
  const current = useRef(value)
  const still = reduceMotion()

  useEffect(() => {
    if (still) return
    const start = current.current
    const delta = target - start
    if (delta === 0) return
    const began = performance.now()
    let raf = 0
    const frame = (now: number) => {
      const t = Math.min(1, (now - began) / duration)
      const next = start + delta * easeOut(t)
      current.current = next
      setValue(next)
      if (t < 1) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [target, duration, still])

  return still ? target : value
}

/** Count-up that renders as a whole number. */
export function useCountUpInt(target: number, duration?: number, from?: number) {
  return Math.round(useCountUp(target, duration, from))
}
