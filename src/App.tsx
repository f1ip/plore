import { useEffect } from "react"

import { useStore } from "@/lib/store"
import { useUi } from "@/lib/ui"
import { useLevelUps } from "@/lib/use-level-ups"
import { AppMark } from "@/components/brand"
import { Builder } from "@/components/builder"
import { AddCrewOverlay } from "@/components/crews"
import { BottomNav, Celebrate, InviteDialog, PremiumDialog, SettingsSheet } from "@/components/overlays"
import { RecapPlayer } from "@/components/recap-player"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Campus } from "@/screens/campus"
import { Capture } from "@/screens/capture"
import { Crew } from "@/screens/crew"
import { Home } from "@/screens/home"
import { Memories } from "@/screens/memories"
import { Profile } from "@/screens/profile"
import { Welcome } from "@/screens/welcome"

function Game() {
  const tab = useUi((s) => s.tab)
  const capture = useUi((s) => s.capture)
  const recapOpen = useUi((s) => s.recapOpen)
  const addCrew = useUi((s) => s.addCrew)
  const campus = useUi((s) => s.campus)
  const tick = useStore((s) => s.tick)
  useLevelUps()

  useEffect(() => window.scrollTo({ top: 0 }), [])

  // Keep the week, season and crew activity current while the app is open.
  useEffect(() => {
    tick()
    const id = setInterval(tick, 60_000)
    const onVisible = () => document.visibilityState === "visible" && tick()
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      clearInterval(id)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [tick])

  return (
    <>
      {tab === "home" && <Home />}
      {tab === "crew" && <Crew />}
      {tab === "memories" && <Memories />}
      {tab === "profile" && <Profile />}
      <BottomNav />
      <Builder />
      <InviteDialog />
      <PremiumDialog />
      <SettingsSheet />
      {capture && <Capture />}
      {recapOpen && <RecapPlayer />}
      {addCrew && <AddCrewOverlay />}
      {campus && <Campus />}
      <Celebrate />
    </>
  )
}

export default function App() {
  const hydrated = useStore((s) => s.hydrated)
  const ready = useStore((s) => !!s.crew && !!s.week)

  return (
    <TooltipProvider>
      <div className="mx-auto min-h-dvh max-w-md bg-background sm:border-x sm:shadow-2xl">
        {!hydrated ? (
          <div className="grid min-h-dvh place-items-center">
            <AppMark className="size-16 animate-pulse" />
          </div>
        ) : ready ? (
          <Game />
        ) : (
          <Welcome />
        )}
      </div>
      <Toaster position="top-center" />
    </TooltipProvider>
  )
}
