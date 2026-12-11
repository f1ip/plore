import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookHeartIcon,
  CheckIcon,
  CopyIcon,
  FastForwardIcon,
  GraduationCapIcon,
  HomeIcon,
  ImagesIcon,
  LogOutIcon,
  PlusIcon,
  RotateCcwIcon,
  Share2Icon,
  UserIcon,
  UsersIcon,
} from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { ACHIEVEMENTS, type Achievement } from "@/lib/achievements";
import { rng } from "@/lib/generate";
import { useCountUpInt } from "@/lib/use-count-up";
import { SEASON, type SeasonLength } from "@/lib/data";
import { useStore, type ProPlan } from "@/lib/store";
import { useUi, type Tab } from "@/lib/ui";
import { AchievementBadge } from "@/components/achievements";
import { MemberAvatar, Sparkle } from "@/components/brand";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

const NAV: { tab: Tab; label: string; icon: typeof HomeIcon }[] = [
  { tab: "home", label: "Home", icon: HomeIcon },
  { tab: "crew", label: "Crew", icon: UsersIcon },
  { tab: "memories", label: "Memories", icon: ImagesIcon },
  { tab: "profile", label: "Profile", icon: UserIcon },
];

export function BottomNav() {
  const tab = useUi((s) => s.tab);
  const setUi = useUi((s) => s.set);
  const item = (n: (typeof NAV)[number]) => (
    <button
      key={n.tab}
      onClick={() => {
        setUi({ tab: n.tab });
        window.scrollTo({ top: 0 });
      }}
      aria-current={tab === n.tab ? "page" : undefined}
      className={cn(
        "flex flex-1 flex-col items-center gap-1 py-1 text-[10px] font-medium transition-colors",
        tab === n.tab ? "text-coral" : "text-muted-foreground",
      )}
    >
      <n.icon className="size-5" />
      {n.label}
      <span
        className={cn(
          "size-1.5 rounded-full",
          tab === n.tab ? "animate-dot-pop bg-lime" : "bg-transparent",
        )}
        aria-hidden
      />
    </button>
  );
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md border-t bg-background/90 px-3 pt-2 pb-safe backdrop-blur-lg">
      <div className="flex items-end">
        {NAV.slice(0, 2).map(item)}
        <div className="flex flex-1 justify-center">
          <button
            aria-label="Build your week"
            onClick={() => setUi({ builderOpen: true })}
            className="-mt-6 grid size-14 place-items-center rounded-full bg-coral text-white shadow-[0_8px_20px_-6px_rgba(255,104,74,0.7)] transition-transform active:scale-90"
          >
            <PlusIcon className="size-7" strokeWidth={2.5} />
          </button>
        </div>
        {NAV.slice(2).map(item)}
      </div>
    </nav>
  );
}

export function InviteDialog() {
  const open = useUi((s) => s.inviteOpen);
  const setUi = useUi((s) => s.set);
  const crew = useStore((s) => s.crew)!;
  const members = useStore((s) => s.members);
  const addMember = useStore((s) => s.addMember);
  const [name, setName] = useState("");
  const [copied, setCopied] = useState(false);
  const message = `Join ${crew.name} on plore. Weekly challenges, a leaderboard, and a season recap of everything we get up to. Code: ${crew.code}`;

  return (
    <Dialog open={open} onOpenChange={(o) => setUi({ inviteOpen: o })}>
      <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl uppercase">
            Bring the crew
          </DialogTitle>
          <DialogDescription>Friends join with this code.</DialogDescription>
        </DialogHeader>
        <div className="rounded-2xl bg-ink p-5 text-center text-paper dark:bg-muted">
          <p className="font-mono text-4xl font-semibold tracking-[0.3em]">
            {crew.code}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            className="rounded-full"
            onClick={async () => {
              await navigator.clipboard?.writeText(crew.code);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? (
              <CheckIcon data-icon="inline-start" />
            ) : (
              <CopyIcon data-icon="inline-start" />
            )}
            {copied ? "Copied" : "Copy code"}
          </Button>
          <Button
            className="rounded-full"
            onClick={async () => {
              try {
                if (navigator.share)
                  await navigator.share({
                    title: "Join my crew on plore",
                    text: message,
                  });
                else {
                  await navigator.clipboard?.writeText(message);
                  toast.success("Invite copied");
                }
              } catch {
                /* share sheet dismissed */
              }
            }}
          >
            <Share2Icon data-icon="inline-start" /> Share invite
          </Button>
        </div>
        <Separator />
        <div>
          <p className="mb-2 text-sm font-medium">
            In the crew ({members.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {members.map((m) => (
              <span
                key={m.id}
                className="flex items-center gap-1.5 rounded-full bg-muted py-1 pr-3 pl-1 text-sm"
              >
                <MemberAvatar member={m} className="size-6 text-xs" />
                {m.id === "me" ? "You" : m.name}
              </span>
            ))}
          </div>
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            addMember(name);
            setName("");
          }}
        >
          <Input
            placeholder="Add someone by name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-9"
            maxLength={20}
          />
          <Button type="submit" variant="secondary" disabled={!name.trim()}>
            Add
          </Button>
        </form>
        <p className="-mt-2 text-xs text-muted-foreground">
          Added friends can be tagged on challenges and earn XP from this
          device.
        </p>
      </DialogContent>
    </Dialog>
  );
}

const PLANS: {
  id: ProPlan;
  name: string;
  price: string;
  per: string;
  note?: string;
}[] = [
  {
    id: "semester",
    name: "Semester",
    price: "$24.99",
    per: "/semester",
    note: "Save 30%",
  },
  { id: "monthly", name: "Monthly", price: "$8.99", per: "/month" },
];

const PERKS = [
  "One pass covers your whole crew",
  "Export your season recap as an HD video",
  "Bonus sponsored side quests with real rewards",
  "Custom season trophies and awards",
];

export function PremiumDialog() {
  const open = useUi((s) => s.premiumOpen);
  const setUi = useUi((s) => s.set);
  const pro = useStore((s) => s.pro);
  const setPro = useStore((s) => s.setPro);
  const [plan, setPlan] = useState<ProPlan>("semester");

  return (
    <Dialog open={open} onOpenChange={(o) => setUi({ premiumOpen: o })}>
      <DialogContent className="max-h-[90dvh] max-w-[calc(100%-2rem)] gap-0 overflow-y-auto p-0 sm:max-w-sm">
        <div className="relative overflow-hidden bg-lime p-6 text-ink">
          <Sparkle className="absolute right-6 bottom-5 size-8" />
          <DialogTitle className="font-display text-5xl">plore+</DialogTitle>
          <DialogDescription className="mt-2 text-ink/80">
            Premium Group Pass. Make the whole season unforgettable.
          </DialogDescription>
        </div>
        <div className="flex flex-col gap-5 p-6">
          <ul className="flex flex-col gap-2.5 text-sm">
            {PERKS.map((p) => (
              <li key={p} className="flex gap-2.5">
                <CheckIcon
                  className="mt-0.5 size-4 shrink-0 text-coral"
                  strokeWidth={3}
                />
                {p}
              </li>
            ))}
          </ul>

          {pro ? (
            <div className="rounded-2xl bg-muted p-4 text-sm">
              <p className="font-semibold">You're on plore+ ({pro})</p>
              <p className="mt-1 text-muted-foreground">
                Preview build: no payment was taken.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3 rounded-full"
                onClick={() => setPro(null)}
              >
                Cancel plan
              </Button>
            </div>
          ) : (
            <>
              <div
                className="grid grid-cols-2 gap-2"
                role="radiogroup"
                aria-label="Plan"
              >
                {PLANS.map((p) => (
                  <button
                    key={p.id}
                    role="radio"
                    aria-checked={plan === p.id}
                    onClick={() => setPlan(p.id)}
                    className={cn(
                      "relative rounded-2xl border-2 p-3 text-left transition-colors",
                      plan === p.id
                        ? "border-coral bg-coral/5"
                        : "border-border",
                    )}
                  >
                    {p.note && (
                      <span className="absolute -top-2.5 right-2 rounded-full bg-coral px-2 py-0.5 text-[10px] font-semibold text-white">
                        {p.note}
                      </span>
                    )}
                    <span className="block text-xs text-muted-foreground">
                      {p.name}
                    </span>
                    <span className="font-mono text-xl font-semibold">
                      {p.price}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {p.per}
                    </span>
                  </button>
                ))}
              </div>
              <Button
                size="lg"
                className="h-12 rounded-full text-base font-semibold"
                onClick={() => {
                  setPro(plan);
                  toast.success("Welcome to plore+", {
                    description: "Preview build: no payment was taken.",
                  });
                  setUi({ premiumOpen: false });
                }}
              >
                Get the Group Pass
              </Button>
            </>
          )}

          <Separator />

          <div className="flex gap-3">
            <BookHeartIcon className="size-5 shrink-0 text-coral" />
            <div className="text-sm">
              <p className="font-semibold">Just want the recap?</p>
              <p className="text-muted-foreground">
                One-off season recaps from $4.99. Deluxe with a printed memory
                book, $9.99 + shipping (coming soon).
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <GraduationCapIcon className="size-5 shrink-0 text-coral" />
            <div className="text-sm">
              <p className="font-semibold">Clubs, dorms & campus orgs</p>
              <p className="text-muted-foreground">
                Run challenges for your whole org. $149–$499/semester.
              </p>
              <Button variant="link" className="h-auto p-0" onClick={() => setUi({ premiumOpen: false, campus: {} })}>
                See campus plans
              </Button>
            </div>
          </div>
          <p className="rounded-xl bg-muted p-3 text-center text-xs text-muted-foreground">
            Your memories are always yours. Free forever, never paywalled.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function SettingsSheet() {
  const open = useUi((s) => s.settingsOpen);
  const setUi = useUi((s) => s.set);
  const crew = useStore((s) => s.crew)!;
  const updateCrew = useStore((s) => s.updateCrew);
  const dropNextWeek = useStore((s) => s.dropNextWeek);
  const tick = useStore((s) => s.tick);
  const reset = useStore((s) => s.reset);
  const leaveCrew = useStore((s) => s.leaveCrew);
  const otherCrews = useStore((s) => Object.keys(s.savedCrews).length);
  const [confirm, setConfirm] = useState<"leave" | "reset" | null>(null);

  return (
    <Sheet open={open} onOpenChange={(o) => setUi({ settingsOpen: o })}>
      <SheetContent side="right" className="w-[90%] sm:max-w-sm">
        <SheetHeader>
          <SheetTitle className="font-heading text-xl font-bold">
            Crew settings
          </SheetTitle>
          <SheetDescription>Changes apply to the whole crew.</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-5 px-4">
          <div className="grid gap-2">
            <Label htmlFor="crewname">Crew name</Label>
            <Input
              id="crewname"
              key={crew.id}
              defaultValue={crew.name}
              onBlur={(e) =>
                e.target.value.trim() &&
                updateCrew({ name: e.target.value.trim() })
              }
            />
          </div>
          <div className="grid gap-2">
            <Label>Season length</Label>
            <Select
              value={crew.season}
              onValueChange={(v) => updateCrew({ season: v as SeasonLength })}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(SEASON) as SeasonLength[]).map((s) => (
                  <SelectItem key={s} value={s}>
                    {SEASON[s].label} · {SEASON[s].weeks} weeks
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            variant="outline"
            className="justify-start"
            onClick={() => {
              setUi({ settingsOpen: false, builderOpen: true });
            }}
          >
            Modes, craziness & workload…
          </Button>

          <Separator />
          <div>
            <p className="text-sm font-medium">Preview tools</p>
            <p className="text-xs text-muted-foreground">
              Fast-forward without waiting a week.
            </p>
          </div>
          <Button
            variant="outline"
            className="justify-start"
            onClick={() => {
              dropNextWeek();
              tick();
              setUi({ settingsOpen: false, tab: "home" });
              toast.success("Next week just dropped");
            }}
          >
            <FastForwardIcon data-icon="inline-start" /> Drop next week now
          </Button>
          <Separator />
          <Button
            variant="outline"
            className="justify-start"
            onClick={() => setConfirm("leave")}
          >
            <LogOutIcon data-icon="inline-start" /> Leave {crew.name}
          </Button>
          <Button
            variant="destructive"
            className="justify-start"
            onClick={() => setConfirm("reset")}
          >
            <RotateCcwIcon data-icon="inline-start" /> Reset everything
          </Button>
        </div>
      </SheetContent>
      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {confirm === "leave"
                ? `Leave ${crew.name}?`
                : "Reset everything?"}
            </DialogTitle>
            <DialogDescription>
              {confirm === "leave"
                ? `Your XP and memories from ${crew.name} will be removed from this device.${otherCrews ? " You'll switch to your next crew." : ""}`
                : "This deletes every crew, your profile, XP and memories from this device. It can't be undone."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(null)}>
              Keep it
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                const action = confirm;
                setConfirm(null);
                setUi({ settingsOpen: false, tab: "home" });
                if (action === "leave") leaveCrew();
                else reset();
              }}
            >
              {confirm === "leave" ? "Leave" : "Reset"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Sheet>
  );
}

const BURST_COLORS = [
  "text-lime",
  "text-coral",
  "text-lavender",
  "text-paper",
  "text-lime",
  "text-coral",
];

/** Two dozen sparkles flying out from the center, each on its own path. */
function SparkleBurst() {
  // Seeded per mount so the layout is stable across re-renders but different each time.
  const [seed] = useState(() => Math.floor(Math.random() * 1e9));
  const bits = useMemo(() => {
    const rand = rng(seed);
    return Array.from({ length: 26 }, (_, i) => {
      const angle = (i / 26) * Math.PI * 2 + (rand() - 0.5) * 0.6;
      const dist = 120 + rand() * 190;
      return {
        dx: `${Math.cos(angle) * dist}px`,
        dy: `${Math.sin(angle) * dist - 40}px`,
        s: (0.5 + rand() * 0.9).toFixed(2),
        rot: `${Math.round((rand() - 0.5) * 540)}deg`,
        delay: `${Math.round(rand() * 180)}ms`,
        dur: `${(1.1 + rand() * 0.7).toFixed(2)}s`,
        size: ["size-4", "size-5", "size-6", "size-8"][i % 4],
        color: BURST_COLORS[i % BURST_COLORS.length],
      };
    });
  }, [seed]);
  return (
    <div
      className="pointer-events-none absolute inset-0 grid place-items-center"
      aria-hidden
    >
      {bits.map((b, i) => (
        <span
          key={i}
          className={cn("absolute animate-burst", b.color)}
          style={
            {
              "--dx": b.dx,
              "--dy": b.dy,
              "--s": b.s,
              "--rot": b.rot,
              "--delay": b.delay,
              "--dur": b.dur,
            } as React.CSSProperties
          }
        >
          <Sparkle className={b.size} />
        </span>
      ))}
    </div>
  );
}

function XpScreen({
  xp,
  title,
  onDone,
}: {
  xp: number;
  title: string;
  onDone: () => void;
}) {
  const shown = useCountUpInt(xp, 1100);
  useEffect(() => {
    const t = setTimeout(onDone, 2400);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <button
      aria-live="polite"
      onClick={onDone}
      className="fixed inset-0 z-60 grid place-items-center bg-ink/80 backdrop-blur-sm animate-in fade-in"
    >
      <SparkleBurst />
      <div className="animate-sparkle-pop text-center text-paper">
        <p className="font-display text-8xl text-lime tabular-nums">+{shown}</p>
        <p className="mt-1 font-mono text-sm tracking-[0.3em]">XP EARNED</p>
        <p className="mx-auto mt-6 max-w-[16rem] font-hand text-2xl leading-snug">
          {title}
        </p>
        <p className="mt-6 text-xs text-paper/60">Saved to Memories</p>
      </div>
    </button>
  );
}

function LevelUpScreen({
  id,
  level,
  onDone,
}: {
  id: string;
  level: number;
  onDone: () => void;
}) {
  const def = ACHIEVEMENTS.find((d) => d.id === id);
  useEffect(() => {
    const t = setTimeout(onDone, 3000);
    return () => clearTimeout(t);
  }, [onDone]);
  if (!def) return null;
  const maxed = level >= def.tiers.length;
  const achievement: Achievement = {
    def,
    level,
    maxed,
    value: def.tiers[level - 1],
    goal: def.tiers[Math.min(level, def.tiers.length - 1)],
  };
  return (
    <button
      aria-live="polite"
      onClick={onDone}
      className="fixed inset-0 z-60 grid place-items-center bg-ink/85 backdrop-blur-sm animate-in fade-in"
    >
      <SparkleBurst />
      <div className="flex flex-col items-center text-center text-paper">
        <p className="font-mono text-xs tracking-[0.35em] text-lime uppercase">
          {level === 1 ? "Unlocked" : maxed ? "Maxed out" : "Level up"}
        </p>
        <div className="mt-5 animate-badge-pop">
          <AchievementBadge a={achievement} size="lg" shine />
        </div>
        <p className="mt-5 font-display text-5xl">{def.title}</p>
        <p className="mt-2 max-w-[17rem] text-sm text-paper/70">
          {def.describe(def.tiers[level - 1])}
        </p>
      </div>
    </button>
  );
}

export function Celebrate() {
  const celebrate = useUi((s) => s.celebrate);
  const levelUps = useUi((s) => s.levelUps);
  const setUi = useUi((s) => s.set);
  const closeXp = useCallback(() => setUi({ celebrate: null }), [setUi]);
  const nextLevelUp = useCallback(
    () => setUi({ levelUps: useUi.getState().levelUps.slice(1) }),
    [setUi],
  );

  if (celebrate)
    return (
      <XpScreen
        key="xp"
        xp={celebrate.xp}
        title={celebrate.title}
        onDone={closeXp}
      />
    );
  const up = levelUps[0];
  if (up)
    return (
      <LevelUpScreen
        key={`${up.id}-${up.level}`}
        id={up.id}
        level={up.level}
        onDone={nextLevelUp}
      />
    );
  return null;
}
