// Relative import: the referee scripts in scripts/referee run this file under plain Node.
import type { Difficulty, Mode } from "../lib/data"

/** One side quest in the classroom round. Every quest is proven with a single photo. */
export interface Quest {
  id: string
  title: string
  detail: string
  mode: Mode
  xp: number
  difficulty: Difficulty
  /** What the photo has to show. The referee judges against this. */
  check: string
  /** The player-facing checklist: what has to be in the photo, in plain words. */
  needs: string[]
  /** One crewmate can do it alone; otherwise the crew does it together. */
  solo?: boolean
  flash?: boolean
}

export const ROUND_MINUTES = 15

/** XP follows difficulty, so the hard quests are worth the walk. */
// Hard pays extra: those quests take real nerve or a clever setup.
export const XP_BY_DIFFICULTY: Record<Difficulty, number> = { 1: 100, 2: 200, 3: 400 }

/** The demo's own difficulty names: plainer than the main app's Chill / Spicy / Unhinged. */
export const LEVEL: Record<Difficulty, string> = { 1: "Easy", 2: "Medium", 3: "Hard" }

type QuestDraft = Omit<Quest, "xp">
const withXp = (q: QuestDraft): Quest => ({ ...q, xp: XP_BY_DIFFICULTY[q.difficulty] })

/**
 * Easy things to do with friends in and around any building, in 15 minutes.
 * Solo quests let every crewmate chip in; together quests need the crew in one shot,
 * which also means a photo of a screen can't pass.
 */
export const QUESTS: Quest[] = (
  [
    // Easy
    { id: "reflection", title: "Crew reflection selfie", detail: "Everyone reflected in one window, glass door or mirror.", mode: "social", difficulty: 1, check: "Two or more people visible as a reflection in a window, glass door or mirror.", needs: ["The whole crew in one reflection"] },
    { id: "rps", title: "Rock-paper-scissors, caught mid-throw", detail: "Best of three. Snap the decisive moment.", mode: "social", difficulty: 1, check: "Two or more people's hands mid rock-paper-scissors (rock, paper or scissors shapes) facing each other.", needs: ["2+ hands mid-throw"] },
    { id: "lineup", title: "Line up tallest to shortest", detail: "No tiptoes. The camera knows.", mode: "social", difficulty: 1, check: "Three or more people standing side by side in a height-ordered line.", needs: ["3+ crewmates in height order"] },
    { id: "shoes", title: "Shoe circle", detail: "Everyone's shoes in a circle, toes touching. Shot from above.", mode: "social", difficulty: 1, check: "Three or more people's shoes arranged in a circle with the toes pointing in, photographed from above.", needs: ["3+ crewmates' shoes", "Toes touching, from above"] },
    { id: "crewcolor", title: "Find something in your crew's color", detail: "Your crew color is on your team screen. One crewmate can do this.", mode: "wildcard", difficulty: 1, solo: true, check: "A real object clearly in the crew's team color, with a person or hand in the shot.", needs: ["A real thing in your crew color", "A crewmate or their hand in the shot"] },
    { id: "outfit", title: "Find something that matches your outfit", detail: "Same color as your shirt, shoes or bag. Solo mission.", mode: "wildcard", difficulty: 1, solo: true, check: "A person standing next to a real object whose color clearly matches something they're wearing.", needs: ["You + a thing that matches your outfit"] },

    // Medium
    { id: "snack", title: "Split one snack with the whole crew", detail: "A vending machine counts. Everyone gets a piece.", mode: "health", difficulty: 2, check: "Two or more people sharing one snack or drink, each holding or eating a piece of it.", needs: ["One snack", "2+ crewmates each with a piece"] },
    { id: "hangout", title: "Plan your next real hangout", detail: "Write what, where and when, then pose with it. Bonus if you actually go.", mode: "social", difficulty: 2, check: "Two or more people holding or next to a handwritten plan (paper, whiteboard, napkin) naming an activity, and a caption saying what and when.", needs: ["The plan written by hand (paper or whiteboard)", "2+ crewmates", "Caption: what + when"] },
    { id: "recreate", title: "Recreate a famous photo or meme", detail: "Name it in the caption so the referee gets it.", mode: "wildcard", difficulty: 2, check: "Two or more people staging a deliberate pose, and a caption naming the photo or meme being recreated.", needs: ["2+ crewmates posing", "Caption: what you recreated"] },
    { id: "mirror", title: "Perfect mirror pose", detail: "Two crewmates, the exact same weird pose, side by side.", mode: "wildcard", difficulty: 2, check: "Two people side by side holding the same unusual pose (matching arms and legs).", needs: ["2 crewmates", "The exact same pose"] },
    { id: "common", title: "Line up one thing you all have in common", detail: "Same phone, same color pen, same snack: everyone puts theirs in the row.", mode: "social", difficulty: 2, check: "Three or more similar items (same type or color) lined up in a row, with hands or people visible.", needs: ["3+ matching items, one from each crewmate", "Hands or people in the shot"] },
    { id: "silhouette", title: "Silhouette shot", detail: "Line up against a bright window or doorway so you're just dark shapes. Strike a pose.", mode: "wildcard", difficulty: 2, check: "Two or more people as dark silhouettes against a bright window, doorway or sky.", needs: ["2+ crewmates as dark silhouettes", "Bright window or doorway behind you"] },

    // Hard: story-worthy, takes nerve or a clever setup
    { id: "starfish", title: "Crew star from above", detail: "Everyone lies down, heads together, bodies out like a star. Someone has to get up high for the shot.", mode: "wildcard", difficulty: 3, check: "Three or more people lying on the ground with heads together and bodies pointing outward like a star, photographed from directly above.", needs: ["3+ crewmates lying down, heads together", "Shot from directly above"] },
    { id: "tower", title: "Build a tower of your stuff, waist-high", detail: "Bags, books, water bottles. It has to stand on its own for the photo.", mode: "wildcard", difficulty: 3, check: "A freestanding stack of personal items (bags, books, bottles) at least as tall as a person's waist, with a person next to it for scale.", needs: ["A freestanding tower of your stuff", "At least waist-high", "A crewmate next to it for scale"] },
    { id: "strangers", title: "Get 5 strangers in your crew photo", detail: "Five people not in this class, all in one shot with your crew. Ask first.", mode: "social", difficulty: 3, check: "A group photo with at least seven people in it, clearly posing together.", needs: ["Your crew + 5 strangers", "Everyone posing together"] },
    { id: "chain", title: "Human chain with 3 strangers", detail: "Your crew and three new people, all holding hands in one line.", mode: "social", difficulty: 3, check: "Five or more people standing in a line holding hands.", needs: ["5+ people in one line", "Everyone holding hands"] },
  ] satisfies QuestDraft[]
).map(withXp)

/** Dropped by the presenter mid-round. The first crew to post one gets FLASH_BONUS on top. */
export const FLASH_QUESTS: Quest[] = (
  [
    { id: "flash-highfive", title: "Mid-air high five", detail: "Both hands touching, both people in the air. Go!", mode: "health", difficulty: 1, flash: true, check: "Two people high-fiving with their hands meeting, at least one of them mid-jump.", needs: ["A high five", "Someone in the air"] },
    { id: "flash-hide", title: "Hide your whole crew in one spot", detail: "Find the best hiding spot. Make the photo look like a game of hide and seek.", mode: "wildcard", difficulty: 2, flash: true, check: "Two or more people partly hidden or crouched behind or inside something, posed like hide and seek.", needs: ["The whole crew hiding", "In one spot"] },
    { id: "flash-copy", title: "Get a stranger to copy your pose", detail: "You strike a pose, they match it. Ask first.", mode: "social", difficulty: 2, flash: true, check: "Two people side by side doing the same pose, one of them not wearing a crew member's look (a stranger).", needs: ["A crewmate + a stranger", "The same pose"] },
    { id: "flash-allcrews", title: "Every crew in one photo", detail: "Round up all the other crews. First crew to post it wins the bonus.", mode: "social", difficulty: 3, flash: true, check: "A large group photo with at least eight people posing together.", needs: ["All the crews in one shot"] },
  ] satisfies QuestDraft[]
).map(withXp)

export const FLASH_BONUS = 100

/** XP for having every crewmate land at least one approved quest. Rewards bringing everyone in. */
export const EVERYONE_BONUS = 150

const ALL = [...QUESTS, ...FLASH_QUESTS]
export const questById = (id: string) => ALL.find((q) => q.id === id)

export interface TeamStyle {
  color: string
  /** Readable text on top of `color`. */
  ink: string
  label: string
  name: string
}

export const TEAM_STYLES: TeamStyle[] = [
  { color: "#ff684a", ink: "#ffffff", label: "Coral", name: "Sunset Club" },
  { color: "#bdaaff", ink: "#171719", label: "Lavender", name: "Late Night Library" },
  { color: "#e5ff65", ink: "#171719", label: "Lime", name: "Side Quest Society" },
  { color: "#7dd3c0", ink: "#171719", label: "Teal", name: "Beach Day Bandits" },
  { color: "#ffb84a", ink: "#171719", label: "Gold", name: "Room 204" },
  { color: "#7cc4ff", ink: "#171719", label: "Sky", name: "The Group Chat" },
]

export const MAX_TEAMS = TEAM_STYLES.length

export const teamStyle = (idx: number) => TEAM_STYLES[idx % TEAM_STYLES.length]

/** Teams of 3–5: about four people each. */
export function suggestedTeams(players: number) {
  return Math.max(1, Math.min(MAX_TEAMS, Math.round(players / 4)))
}
