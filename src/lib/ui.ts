import { create } from "zustand"

export type Tab = "home" | "crew" | "memories" | "profile"

interface Ui {
  tab: Tab
  /** Challenge being completed; `withCamera` false skips straight to the caption step. */
  capture: { challengeId: string; withCamera: boolean } | null
  celebrate: { xp: number; title: string } | null
  /** Achievements that just leveled, shown one at a time after the XP screen. */
  levelUps: { id: string; level: number }[]
  builderOpen: boolean
  premiumOpen: boolean
  recapOpen: boolean
  settingsOpen: boolean
  inviteOpen: boolean
  /** Starting or joining another crew from inside the app. */
  addCrew: "create" | "join" | null
  /** Campus & org plans page; a plan id preselects it in the form. */
  campus: { plan?: string } | null
  set: (patch: Partial<Omit<Ui, "set">>) => void
}

export const useUi = create<Ui>()((set) => ({
  tab: "home",
  capture: null,
  celebrate: null,
  levelUps: [],
  builderOpen: false,
  premiumOpen: false,
  recapOpen: false,
  settingsOpen: false,
  inviteOpen: false,
  addCrew: null,
  campus: null,
  set: (patch) => set(patch),
}))
