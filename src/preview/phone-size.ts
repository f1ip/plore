import { useEffect, useState } from "react"

export const SCREEN_W = 393
export const SCREEN_H = 852
export const BEZEL = 12
export const STATUS_H = 54
export const FRAME_W = SCREEN_W + BEZEL * 2
export const FRAME_H = SCREEN_H + BEZEL * 2

/** Fits the frame inside the viewport, leaving `padY` vertically and `padX` horizontally. */
export function usePhoneScale(padY = 48, padX = 32, max = 1) {
  const calc = () => Math.min(max, (window.innerHeight - padY) / FRAME_H, (window.innerWidth - padX) / FRAME_W)
  const [scale, setScale] = useState(calc)
  useEffect(() => {
    const onResize = () => setScale(calc())
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return scale
}
