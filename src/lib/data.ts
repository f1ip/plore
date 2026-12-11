import {
  BookOpenIcon,
  FootprintsIcon,
  SparklesIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react"

export type Mode = "social" | "academic" | "health" | "wildcard"
export type Difficulty = 1 | 2 | 3
export type Workload = "light" | "normal" | "exam"
export type SeasonLength = "quarter" | "semester" | "year"

export interface Challenge {
  id: string
  title: string
  detail?: string
  mode: Mode
  xp: number
  target: number
  /** Unit shown after the target, e.g. "hrs" or "steps". Empty for simple counts. */
  unit: string
  difficulty: Difficulty
  together?: boolean
  photo?: boolean
  newPlace?: boolean
  outsideMinutes?: number
  sponsor?: string
  custom?: boolean
}

export interface WeekChallenge extends Challenge {
  progress: number
  completedAt?: string
}

export interface Member {
  id: string
  name: string
  color: string
  /** Square JPEG data URL from the camera roll. */
  photo?: string
  demo?: boolean
}

export interface XpEvent {
  id: string
  memberId: string
  challengeId: string
  title: string
  mode: Mode
  xp: number
  at: string
  difficulty: Difficulty
  newPlace?: boolean
  outsideMinutes?: number
  photo?: boolean
}

export interface Memory {
  id: string
  eventId: string
  challengeId: string
  title: string
  mode: Mode
  xp: number
  at: string
  caption: string
  place?: string
  photo?: string
  memberIds: string[]
  difficulty: Difficulty
}

export const MODES: Record<
  Mode,
  { label: string; blurb: string; icon: LucideIcon; tile: string; dot: string }
> = {
  social: {
    label: "Social",
    blurb: "Side quests: meet people, go out, say yes",
    icon: UsersIcon,
    tile: "bg-coral/15 text-coral",
    dot: "bg-coral",
  },
  academic: {
    label: "Academic",
    blurb: "Lock in: study, ace it, reach out",
    icon: BookOpenIcon,
    tile: "bg-lavender/30 text-[#6b4fe0] dark:text-lavender",
    dot: "bg-lavender",
  },
  health: {
    label: "Health",
    blurb: "Move: steps, sleep, sunrise walks",
    icon: FootprintsIcon,
    tile: "bg-lime/60 text-ink dark:bg-lime/20 dark:text-lime",
    dot: "bg-lime",
  },
  wildcard: {
    label: "Wildcard",
    blurb: "Chaos: new places, dares, core memories",
    icon: SparklesIcon,
    tile: "bg-ink text-lime dark:bg-paper dark:text-ink",
    dot: "bg-ink dark:bg-paper",
  },
}

export const MODE_ORDER: Mode[] = ["social", "academic", "health", "wildcard"]

export const DIFFICULTY: Record<Difficulty, { label: string; note: string }> = {
  1: { label: "Chill", note: "Easy wins, low stakes" },
  2: { label: "Spicy", note: "A little outside your comfort zone" },
  3: { label: "Unhinged", note: "Story-worthy. Bring a camera." },
}

export const WORKLOAD: Record<Workload, { label: string; note: string }> = {
  light: { label: "Light week", note: "More side quests, more chaos" },
  normal: { label: "Normal week", note: "A balanced mix" },
  exam: { label: "Exam week", note: "Mostly lock-in, a few breathers" },
}

export const SEASON: Record<SeasonLength, { label: string; weeks: number }> = {
  quarter: { label: "Quarter", weeks: 10 },
  semester: { label: "Semester", weeks: 15 },
  year: { label: "Year", weeks: 52 },
}

export const MEMBER_COLORS = [
  "#ff684a",
  "#bdaaff",
  "#e5ff65",
  "#171719",
  "#7dd3c0",
  "#ffb84a",
]

export const DEMO_FRIENDS: Omit<Member, "id">[] = [
  { name: "Jordan", color: "#bdaaff", demo: true },
  { name: "Maya", color: "#e5ff65", demo: true },
  { name: "Leo", color: "#171719", demo: true },
  { name: "Tess", color: "#7dd3c0", demo: true },
]

/** Extra demo people so each joined sample crew has a different cast. */
export const DEMO_NAMES = ["Jordan", "Maya", "Leo", "Tess", "Priya", "Marcus", "Ava", "Noah", "Zoe", "Eli", "Sofia", "Kai"]

export const DEMO_CREW_NAMES = [
  "Sunset Club",
  "Late Night Library",
  "Side Quest Society",
  "Beach Day Bandits",
  "Room 204",
  "The Group Chat",
  "Sunday Runners",
]

export const BANK: Challenge[] = [
  // Social — side quests
  { id: "s-meet3", title: "Meet 3 new people", mode: "social", xp: 150, target: 3, unit: "", difficulty: 1, photo: true },
  { id: "s-photo3", title: "Take a photo with 3 new people", mode: "social", xp: 150, target: 1, unit: "", difficulty: 2, photo: true },
  { id: "s-compliment", title: "Compliment 5 strangers", mode: "social", xp: 120, target: 5, unit: "", difficulty: 2 },
  { id: "s-dinner", title: "Eat dinner with someone outside the crew", mode: "social", xp: 100, target: 1, unit: "", difficulty: 1 },
  { id: "s-event", title: "Go to an event you'd normally skip", mode: "social", xp: 180, target: 1, unit: "", difficulty: 2, newPlace: true, photo: true },
  { id: "s-line", title: "Start a conversation while waiting in line", mode: "social", xp: 120, target: 1, unit: "", difficulty: 2 },
  { id: "s-host", title: "Host a crew dinner", mode: "social", xp: 200, target: 1, unit: "", difficulty: 2, together: true, photo: true },
  { id: "s-karaoke", title: "Karaoke. One song. Full commitment.", mode: "social", xp: 250, target: 1, unit: "", difficulty: 3, together: true, photo: true, newPlace: true },
  { id: "s-major", title: "Talk to someone in a totally different major", mode: "social", xp: 100, target: 1, unit: "", difficulty: 1 },
  { id: "s-rec", title: "Ask a stranger for their favorite spot, then go", mode: "social", xp: 220, target: 1, unit: "", difficulty: 3, newPlace: true, photo: true },

  // Academic
  { id: "a-study2", title: "Study for 2 hours (no phone)", mode: "academic", xp: 200, target: 2, unit: "hrs", difficulty: 1 },
  { id: "a-quiz", title: "Ace a quiz (90%+)", mode: "academic", xp: 250, target: 1, unit: "", difficulty: 2 },
  { id: "a-oh", title: "Go to office hours", mode: "academic", xp: 150, target: 1, unit: "", difficulty: 1 },
  { id: "a-outreach", title: "Cold-email someone whose work you admire", mode: "academic", xp: 180, target: 1, unit: "", difficulty: 2 },
  { id: "a-pomo", title: "Pomodoro marathon", detail: "Six 25-minute focus blocks.", mode: "academic", xp: 220, target: 6, unit: "blocks", difficulty: 2 },
  { id: "a-teach", title: "Teach the crew something you learned", mode: "academic", xp: 150, target: 1, unit: "", difficulty: 1, together: true },
  { id: "a-early", title: "Finish an assignment 24h early", mode: "academic", xp: 200, target: 1, unit: "", difficulty: 2 },
  { id: "a-lockin", title: "Library lock-in with the crew", mode: "academic", xp: 300, target: 4, unit: "hrs", difficulty: 3, together: true, photo: true },
  { id: "a-read", title: "Read 50 pages for fun", mode: "academic", xp: 120, target: 50, unit: "pages", difficulty: 1 },

  // Health
  { id: "h-steps", title: "Hit 10,000 steps", mode: "health", xp: 180, target: 10000, unit: "steps", difficulty: 1, outsideMinutes: 60 },
  { id: "h-5k", title: "Run a 5K together", mode: "health", xp: 300, target: 1, unit: "", difficulty: 3, together: true, outsideMinutes: 40, photo: true },
  { id: "h-sunrise", title: "Sunrise walk", mode: "health", xp: 200, target: 1, unit: "", difficulty: 2, outsideMinutes: 45, photo: true },
  { id: "h-class", title: "Try a new workout class", mode: "health", xp: 180, target: 1, unit: "", difficulty: 2, newPlace: true },
  { id: "h-water", title: "Drink 8 glasses of water a day", mode: "health", xp: 120, target: 7, unit: "days", difficulty: 1 },
  { id: "h-sleep", title: "In bed before midnight", mode: "health", xp: 150, target: 5, unit: "nights", difficulty: 2 },
  { id: "h-cook", title: "Cook a real meal together", mode: "health", xp: 160, target: 1, unit: "", difficulty: 1, together: true, photo: true },
  { id: "h-outside", title: "30 min outside, phone in pocket", mode: "health", xp: 120, target: 30, unit: "min", difficulty: 1, outsideMinutes: 30 },
  { id: "h-hike", title: "Hike somewhere with a view", mode: "health", xp: 280, target: 1, unit: "", difficulty: 3, outsideMinutes: 120, newPlace: true, photo: true },

  // Wildcard
  { id: "w-new", title: "Try somewhere new together", mode: "wildcard", xp: 150, target: 1, unit: "", difficulty: 1, together: true, newPlace: true, photo: true },
  { id: "w-swap", title: "Swap outfits for a day", mode: "wildcard", xp: 200, target: 1, unit: "", difficulty: 2, together: true, photo: true },
  { id: "w-sunset", title: "Watch the sunset from somewhere new", mode: "wildcard", xp: 180, target: 1, unit: "", difficulty: 1, outsideMinutes: 45, newPlace: true, photo: true },
  { id: "w-yes", title: "Say yes to the first plan someone suggests", mode: "wildcard", xp: 200, target: 1, unit: "", difficulty: 2 },
  { id: "w-recreate", title: "Recreate an old photo", mode: "wildcard", xp: 180, target: 1, unit: "", difficulty: 2, together: true, photo: true },
  { id: "w-plunge", title: "Cold plunge in the ocean (or a lake)", mode: "wildcard", xp: 300, target: 1, unit: "", difficulty: 3, together: true, outsideMinutes: 30, newPlace: true, photo: true },
  { id: "w-daytrip", title: "Spontaneous day trip", mode: "wildcard", xp: 350, target: 1, unit: "", difficulty: 3, together: true, outsideMinutes: 240, newPlace: true, photo: true },
  { id: "w-order", title: "Order something you can't pronounce", mode: "wildcard", xp: 120, target: 1, unit: "", difficulty: 1 },
  { id: "w-dance", title: "Learn a dance trend and post it", mode: "wildcard", xp: 200, target: 1, unit: "", difficulty: 3, together: true, photo: true },
  { id: "w-golden", title: "Golden hour hike", detail: "Sponsored side quest. Finish it for a bonus.", mode: "wildcard", xp: 300, target: 1, unit: "", difficulty: 2, together: true, outsideMinutes: 90, newPlace: true, photo: true, sponsor: "Trailhead Co." },
]

export function formatAmount(n: number, unit: string) {
  if (unit === "steps") return n >= 1000 ? `${+(n / 1000).toFixed(1)}k` : `${n}`
  return `${n}`
}

export function formatProgress(c: Pick<Challenge, "target" | "unit"> & { progress: number }) {
  const shown = `${formatAmount(c.progress, c.unit)}/${formatAmount(c.target, c.unit)}`
  return c.unit && c.unit !== "steps" ? `${shown} ${c.unit}` : shown
}
