import { useState } from "react"
import {
  ArrowLeftIcon,
  BarChart3Icon,
  CheckIcon,
  GraduationCapIcon,
  MegaphoneIcon,
  PencilLineIcon,
  ShieldCheckIcon,
  TrophyIcon,
  UsersRoundIcon,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import { useStore, type CampusRequest } from "@/lib/store"
import { useUi } from "@/lib/ui"
import { Logo, Scribble, Sparkle, StickyNote } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface Plan {
  id: string
  name: string
  price: number
  blurb: string
  members: string
  perks: string[]
  tone: string
  popular?: boolean
}

const PLANS: Plan[] = [
  {
    id: "club",
    name: "Club",
    price: 149,
    blurb: "One club, one leaderboard.",
    members: "Up to 50 members",
    perks: ["Private org crew with its own code", "Custom challenge packs for your club", "Org leaderboard and weekly winners", "Season recap for the whole club"],
    tone: "bg-lavender text-ink",
  },
  {
    id: "org",
    name: "Org",
    price: 299,
    blurb: "Dorms, Greek life, big clubs.",
    members: "Up to 250 members",
    perks: ["Everything in Club", "Up to 10 linked crews under one org", "Admin dashboard: participation, top challenges", "Branded challenges with your org's name and colors", "Printed memory book discount for members"],
    tone: "bg-lime text-ink",
    popular: true,
  },
  {
    id: "campus",
    name: "Campus",
    price: 499,
    blurb: "Orientation, rec, student life.",
    members: "Unlimited members",
    perks: ["Everything in Org", "Campus-wide events and challenge drops", "Revenue share on sponsored challenges", "Dedicated onboarding and support", "Semester impact report for your office"],
    tone: "bg-ink text-paper dark:bg-card",
  },
]

const FOR: { icon: LucideIcon; label: string }[] = [
  { icon: UsersRoundIcon, label: "Clubs & societies" },
  { icon: GraduationCapIcon, label: "Orientation weeks" },
  { icon: ShieldCheckIcon, label: "Dorms & RAs" },
  { icon: TrophyIcon, label: "Intramurals & rec" },
  { icon: MegaphoneIcon, label: "Greek life" },
  { icon: BarChart3Icon, label: "Student government" },
]

const ROLES = ["Student leader", "Club officer", "Resident advisor", "Staff / administrator", "Faculty", "Other"]
const SIZES = ["Under 25", "25–50", "50–100", "100–250", "250–1,000", "1,000+"]

export function Campus() {
  const open = useUi((s) => s.campus)!
  const setUi = useUi((s) => s.set)
  const me = useStore((s) => s.me)
  const request = useStore((s) => s.campusRequest)
  const setCampusRequest = useStore((s) => s.setCampusRequest)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<Omit<CampusRequest, "at">>(() => ({
    org: request?.org ?? "",
    school: request?.school ?? "",
    role: request?.role ?? "",
    email: request?.email ?? "",
    size: request?.size ?? "",
    plan: open.plan ?? request?.plan ?? "org",
  }))
  const set = (patch: Partial<typeof draft>) => setDraft((d) => ({ ...d, ...patch }))
  const close = () => setUi({ campus: null })
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email)
  const valid = draft.org.trim() && draft.school.trim() && draft.role && draft.size && emailOk
  const showForm = !request || editing

  const submit = () => {
    if (!valid) return
    setCampusRequest({ ...draft, org: draft.org.trim(), school: draft.school.trim(), email: draft.email.trim(), at: new Date().toISOString() })
    setEditing(false)
    toast.success("You're on the list", { description: "We'll reach out before the semester starts." })
    document.getElementById("campus-top")?.scrollIntoView({ behavior: "smooth" })
  }

  const pickPlan = (id: string) => {
    set({ plan: id })
    if (request && !editing) setEditing(true)
    document.getElementById("campus-form")?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-md overflow-y-auto bg-background pb-safe">
      <div id="campus-top" className="dark relative overflow-hidden bg-ink px-5 pt-4 pb-10 text-paper">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="icon-lg" className="-ml-2 rounded-full text-paper hover:bg-paper/10" onClick={close} aria-label="Back">
            <ArrowLeftIcon />
          </Button>
          <span className="flex items-baseline gap-1.5">
            <Logo className="text-xl text-paper" />
            <span className="font-mono text-[10px] tracking-[0.3em] text-lime uppercase">campus</span>
          </span>
        </div>
        <p className="mt-8 font-mono text-[11px] tracking-[0.3em] text-paper/60 uppercase">College & organization plans</p>
        <h1 className="font-display mt-3 text-[2.6rem] uppercase">
          Run it for
          <br />
          your whole org<span className="text-coral">.</span>
        </h1>
        <p className="mt-4 max-w-[19rem] text-paper/75">
          Weekly challenges, leaderboards and a season recap for every member, under your org's name. Members keep their memories free, forever.
        </p>
        <StickyNote className="absolute -right-2 top-14 text-sm leading-tight" tilt={7}>
          make life
          <br />a game.
        </StickyNote>
        <Sparkle className="absolute right-8 bottom-6 size-6 text-lime" />
      </div>

      {request && !editing && (
        <section className="relative z-10 mx-5 -mt-5 rounded-2xl bg-lime p-4 text-ink shadow-card">
          <div className="flex items-start gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-lime">
              <CheckIcon className="size-4" strokeWidth={3} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-heading text-lg leading-tight font-bold">You're on the list</p>
              <p className="mt-1 text-sm">
                {request.org} · {request.school} · {PLANS.find((p) => p.id === request.plan)?.name ?? "Org"} plan
              </p>
              <p className="mt-0.5 text-xs text-ink/70">We'll email {request.email} before the semester starts.</p>
            </div>
            <Button variant="ghost" size="icon-sm" className="rounded-full text-ink hover:bg-ink/10" aria-label="Edit request" onClick={() => setEditing(true)}>
              <PencilLineIcon />
            </Button>
          </div>
        </section>
      )}

      <section className="px-5 pt-10">
        <h2 className="font-display text-2xl uppercase">Built for</h2>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {FOR.map(({ icon: Icon, label }) => (
            <div key={label} className="flex items-center gap-2.5 rounded-2xl bg-card px-3 py-2.5 text-sm font-medium shadow-card">
              <Icon className="size-4 shrink-0 text-coral" />
              {label}
            </div>
          ))}
        </div>
      </section>

      <section className="px-5 pt-10">
        <h2 className="font-display text-2xl uppercase">
          Plans<Sparkle className="mb-3 ml-1 size-3 text-coral" />
        </h2>
        <p className="text-sm text-muted-foreground">Per semester, billed to the org. Members never pay.</p>
        <div className="mt-4 flex flex-col gap-3">
          {PLANS.map((p) => {
            const selected = draft.plan === p.id
            return (
              <div key={p.id} className={cn("relative rounded-3xl p-5 shadow-card", p.tone, selected && "ring-3 ring-coral ring-offset-2 ring-offset-background")}>
                {p.popular && (
                  <span className="absolute -top-2.5 right-5 rounded-full bg-coral px-2.5 py-0.5 text-[10px] font-bold text-white uppercase">Most popular</span>
                )}
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="font-display text-3xl">{p.name}</p>
                    <p className="mt-0.5 text-sm opacity-75">{p.blurb}</p>
                  </div>
                  <p className="text-right">
                    <span className="font-mono text-3xl font-semibold">${p.price}</span>
                    <span className="block font-mono text-[10px] tracking-widest uppercase opacity-70">/ semester</span>
                  </p>
                </div>
                <p className="mt-4 font-mono text-[11px] tracking-widest uppercase opacity-80">{p.members}</p>
                <ul className="mt-2 flex flex-col gap-1.5 text-sm">
                  {p.perks.map((perk) => (
                    <li key={perk} className="flex gap-2">
                      <CheckIcon className="mt-0.5 size-4 shrink-0 text-coral" strokeWidth={3} />
                      {perk}
                    </li>
                  ))}
                </ul>
                <Button
                  className={cn("mt-5 h-11 w-full rounded-full font-semibold", selected ? "bg-coral text-white hover:bg-coral/90" : "bg-ink text-paper hover:bg-ink/85 dark:bg-paper dark:text-ink")}
                  onClick={() => pickPlan(p.id)}
                >
                  {selected ? "Selected" : `Choose ${p.name}`}
                </Button>
              </div>
            )
          })}
        </div>
      </section>

      {showForm && (
        <section id="campus-form" className="scroll-mt-4 px-5 pt-12">
          <h2 className="font-display text-2xl uppercase">{request ? "Update your request" : "Get early access"}</h2>
          <p className="text-sm text-muted-foreground">Campus plans roll out next semester. Tell us about your org and we'll hold your spot.</p>
          <form
            className="mt-5 flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
          >
            <div className="grid gap-2">
              <Label htmlFor="c-org">Organization</Label>
              <Input id="c-org" className="h-11" placeholder="Outdoors Club" value={draft.org} onChange={(e) => set({ org: e.target.value })} maxLength={60} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="c-school">School</Label>
              <Input id="c-school" className="h-11" placeholder="UCLA" value={draft.school} onChange={(e) => set({ school: e.target.value })} maxLength={60} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label>Your role</Label>
                <Select value={draft.role} onValueChange={(v) => set({ role: v })}>
                  <SelectTrigger className="h-11 w-full">
                    <SelectValue placeholder="Pick one" />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((r) => (
                      <SelectItem key={r} value={r}>
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Members</Label>
                <Select value={draft.size} onValueChange={(v) => set({ size: v })}>
                  <SelectTrigger className="h-11 w-full">
                    <SelectValue placeholder="How many?" />
                  </SelectTrigger>
                  <SelectContent>
                    {SIZES.map((r) => (
                      <SelectItem key={r} value={r}>
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="c-email">
                Email <span className="font-normal text-muted-foreground">(school email works best)</span>
              </Label>
              <Input
                id="c-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                className="h-11"
                placeholder={me ? `${me.name.toLowerCase()}@school.edu` : "you@school.edu"}
                value={draft.email}
                onChange={(e) => set({ email: e.target.value })}
                aria-invalid={draft.email.length > 0 && !emailOk}
              />
            </div>
            <div className="grid gap-2">
              <Label>Plan</Label>
              <Select value={draft.plan} onValueChange={(v) => set({ plan: v })}>
                <SelectTrigger className="h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PLANS.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name} · ${p.price}/semester
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" size="lg" className="mt-2 h-12 rounded-full text-base font-semibold" disabled={!valid}>
              {request ? "Save changes" : "Request early access"}
              <Sparkle data-icon="inline-end" />
            </Button>
            {request && (
              <Button type="button" variant="ghost" className="rounded-full" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            )}
            <p className="text-center text-xs text-muted-foreground">Preview build: your request is saved on this device only.</p>
          </form>
        </section>
      )}

      <section className="px-5 pt-12 pb-10">
        <div className="rounded-3xl bg-card p-5 shadow-card">
          <p className="font-hand text-2xl leading-tight">
            same people.
            <br />
            more stories.
          </p>
          <Scribble className="mt-1 text-coral" />
          <ul className="mt-4 flex flex-col gap-2 text-sm text-muted-foreground">
            <li>Memories, photos and recaps stay free for every member, always.</li>
            <li>Org admins see participation, never private memories.</li>
            <li>Cancel any time before the next semester.</li>
          </ul>
        </div>
      </section>
    </div>
  )
}
