import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDownIcon,
  ArrowUpRightIcon,
  CheckIcon,
  RotateCcwIcon,
  XIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Logo, Scribble, Sparkle, StickyNote } from "@/components/brand";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { STOPS, createDriver, type Stop } from "@/preview/driver";
import { PhoneFrame } from "@/preview/phone";
import { usePhoneScale } from "@/preview/phone-size";
import { SCENARIOS, loadScenario, type ScenarioId } from "@/preview/scenarios";

const TEAM = [
  { name: "Thayer Bernier", color: "#ff684a", fg: "#fff" },
  { name: "Shiyo Ohashi", color: "#bdaaff", fg: "#171719" },
  { name: "Adwin Sujin", color: "#e5ff65", fg: "#171719" },
];

const SECTIONS = [
  { id: "title", n: "01", label: "Title" },
  { id: "setting", n: "02", label: "Social setting" },
  { id: "challenge", n: "03", label: "Challenge & opportunity" },
  { id: "idea", n: "04", label: "The idea" },
  { id: "prototype", n: "05", label: "Prototype" },
  { id: "appendix", n: "06", label: "Appendix" },
];

/** Slide-number eyebrow plus the big uppercase display heading every section opens with. */
function Heading({
  n,
  kicker,
  children,
  className,
  light,
}: {
  n: string;
  kicker: string;
  children: React.ReactNode;
  className?: string;
  light?: boolean;
}) {
  return (
    <div className={className}>
      <p
        className={cn(
          "font-mono text-[11px] tracking-[0.3em] uppercase",
          light ? "text-paper/60" : "text-ink/55",
        )}
      >
        {n} — {kicker}
      </p>
      <h2
        className={cn(
          "font-display mt-4 text-[clamp(2.4rem,5.2vw,4.6rem)] uppercase",
          light ? "text-paper" : "text-ink",
        )}
      >
        {children}
      </h2>
    </div>
  );
}

function Polaroid({
  src,
  alt,
  caption,
  tilt = -2,
  className,
}: {
  src: string;
  alt: string;
  caption?: string;
  tilt?: number;
  className?: string;
}) {
  return (
    <figure
      className={cn(
        "bg-white p-3 pb-4 shadow-[0_18px_40px_-18px_rgba(23,23,25,0.45)]",
        className,
      )}
      style={{ transform: `rotate(${tilt}deg)` }}
    >
      <img src={src} alt={alt} className="block w-full" loading="lazy" />
      {caption && (
        <figcaption className="mt-3 font-hand text-lg leading-tight text-ink">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

function useActiveSection() {
  const [active, setActive] = useState("title");
  useEffect(() => {
    const els = SECTIONS.map((s) => document.getElementById(s.id)).filter(
      Boolean,
    ) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-40% 0px -50% 0px", threshold: [0, 0.2, 0.5] },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return active;
}

export function Pitch() {
  const active = useActiveSection();
  const dark = active === "title";
  return (
    <div className="bg-paper text-ink">
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-40 transition-colors",
          dark ? "text-paper" : "bg-paper/85 text-ink backdrop-blur-md",
        )}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3 sm:px-8">
          <a href="#title" className="flex items-baseline gap-2">
            <Logo className="text-2xl" />
            <span
              className={cn(
                "hidden font-mono text-[10px] tracking-[0.3em] uppercase sm:inline",
                dark ? "text-paper/60" : "text-ink/50",
              )}
            >
              COGS123 · Phase 1
            </span>
          </a>
          <nav className="hidden items-center gap-1 md:flex">
            {SECTIONS.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                  active === s.id
                    ? dark
                      ? "bg-paper text-ink"
                      : "bg-ink text-paper"
                    : dark
                      ? "text-paper/70 hover:text-paper"
                      : "text-ink/60 hover:text-ink",
                )}
              >
                <span className="mr-1.5 font-mono opacity-60">{s.n}</span>
                {s.label}
              </a>
            ))}
          </nav>
          <a
            href="/"
            className={cn(
              "rounded-full px-4 py-1.5 text-xs font-semibold transition-colors",
              dark
                ? "bg-paper text-ink hover:bg-paper/90"
                : "bg-coral text-white hover:bg-coral/90",
            )}
          >
            Open the app
          </a>
        </div>
      </header>

      <Title />
      <Setting />
      <Challenge />
      <Idea />
      <Prototype />
      <Appendix />

      <footer className="border-t border-ink/10 px-5 py-10 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Logo className="text-2xl" />
            <p className="mt-1 font-mono text-[11px] tracking-[0.25em] text-ink/55 uppercase">
              Life is better when you play.
            </p>
          </div>
          <p className="text-sm text-ink/55">
            Group 4 · COGS123 Phase 1 · Thayer Bernier, Shiyo Ohashi, Adwin
            Sujin
          </p>
        </div>
      </footer>
    </div>
  );
}

function Title() {
  return (
    <section
      id="title"
      className="dark relative flex min-h-dvh flex-col overflow-hidden bg-ink text-paper"
    >
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(90% 60% at 50% 40%, #ffb36b 0%, #ff684a 24%, #8c3a4f 48%, #2a1a2e 70%, #171719 88%)",
        }}
      />
      <div
        aria-hidden
        className="absolute top-[34%] left-1/2 size-28 -translate-x-1/2 rounded-full bg-[#ffe1a8] blur-lg"
      />
      <svg
        aria-hidden
        viewBox="0 0 400 120"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 h-[32%] w-full fill-ink"
      >
        <path d="M0 70 Q120 20 200 40 T400 60 L400 120 L0 120Z" />
        <path
          d="M0 60 L18 52 L30 58 L44 40 L58 48 L70 30 L84 46 L100 38 L112 50 L130 44 L150 55 L170 48 L190 54 L210 46 L232 52 L252 40 L272 50 L290 32 L306 46 L322 38 L340 50 L360 42 L380 52 L400 46 L400 120 L0 120Z"
          opacity=".55"
        />
      </svg>

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-end px-5 pt-32 pb-16 sm:px-8">
        <p className="ml-auto max-w-[11rem] rotate-[-7deg] text-right font-hand text-xl leading-tight text-paper/90 sm:text-2xl">
          same people. more stories.
          <Scribble className="ml-auto text-paper/80" />
        </p>
        <Logo className="mt-10 text-[clamp(5rem,16vw,11rem)] text-paper" />
        <p className="mt-3 font-mono text-xs tracking-[0.35em] text-paper/80 uppercase sm:text-sm">
          Life is better
          <br />
          when you play.
        </p>

        <div className="mt-14 flex flex-col gap-6 border-t border-paper/20 pt-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[11px] tracking-[0.3em] text-paper/60 uppercase">
              01 — Title
            </p>
            <h1 className="mt-2 font-heading text-3xl font-bold sm:text-4xl">
              COGS123 · Phase 1 Pitch
              <span className="text-coral">.</span>
            </h1>
            <p className="mt-1 text-paper/70">Group 4</p>
          </div>
          <ul className="flex flex-wrap gap-2">
            {TEAM.map((m) => (
              <li
                key={m.name}
                className="flex items-center gap-2 rounded-full bg-paper/10 py-1 pr-4 pl-1 text-sm backdrop-blur"
              >
                <span
                  className="grid size-7 place-items-center rounded-full font-heading text-xs font-bold"
                  style={{ background: m.color, color: m.fg }}
                >
                  {m.name[0]}
                </span>
                {m.name}
              </li>
            ))}
          </ul>
        </div>
        <a
          href="#prototype"
          className="mt-10 inline-flex w-fit items-center gap-2 rounded-full bg-paper px-5 py-2.5 text-sm font-semibold text-ink hover:bg-paper/90"
        >
          Skip to the prototype <ArrowDownIcon className="size-4" />
        </a>
      </div>
    </section>
  );
}

function Setting() {
  return (
    <section id="setting" className="px-5 py-24 sm:px-8">
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1.1fr_1fr] lg:items-center">
        <div>
          <Heading n="02" kicker="Social setting">
            Different schedules.
            <br />
            Same crew<span className="text-coral">.</span>
          </Heading>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink/70">
            Our social setting is small groups of friends who want to spend more
            meaningful time together but have different schedules, interests,
            and routines.
          </p>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink/70">
            The app connects their digital group space with real-world
            activities, encouraging friends to complete challenges individually
            or together, share proof and progress, and create shared memories.
          </p>
          <dl className="mt-10 grid gap-4 sm:grid-cols-3">
            {[
              [
                "Who",
                "Close friend groups, roommates, classmates, or long-distance friends",
              ],
              [
                "Where",
                "Campus, coffee shops, gyms, outdoors, restaurants, and everyday social spaces",
              ],
              [
                "How they interact",
                "Choose challenges → complete them → share photos & progress → compete & celebrate together",
              ],
            ].map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-white p-4 shadow-card">
                <dt className="font-mono text-[10px] tracking-[0.25em] text-coral uppercase">
                  {k}
                </dt>
                <dd className="mt-2 text-sm leading-relaxed text-ink/75">
                  {v}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-10 font-heading text-xl font-bold sm:text-2xl">
            "The phone coordinates the experience. The friendship happens in the
            real world."
          </p>
        </div>
        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <Polaroid
            src="/pitch/setting-study.jpg"
            alt="Four friends studying together at a café table"
            caption="study session, but together."
            tilt={-3}
            className="w-[78%]"
          />
          <Polaroid
            src="/pitch/setting-picnic.jpg"
            alt="Friends sharing a picnic on the grass"
            caption="touch grass: achieved."
            tilt={3}
            className="-mt-10 ml-auto w-[80%]"
          />
          <StickyNote
            className="absolute -top-4 right-0 text-sm leading-tight"
            tilt={6}
          >
            go outside.
          </StickyNote>
        </div>
      </div>
    </section>
  );
}

function Challenge() {
  return (
    <section id="challenge" className="px-5 py-24 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Heading n="03" kicker="Key challenge & opportunity">
          Make it happen,
          <br />
          not just happen to post<span className="text-coral">.</span>
        </Heading>
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          <div className="rounded-3xl bg-ink p-7 text-paper shadow-card sm:p-9">
            <p className="font-mono text-[11px] tracking-[0.3em] text-lime uppercase">
              Key challenge
            </p>
            <h3 className="mt-3 font-heading text-2xl font-bold sm:text-3xl">
              Sustaining engagement while coordinating group participation.
            </h3>
            <p className="mt-5 leading-relaxed text-paper/75">
              In traditional social media users engage independently through
              scrolling. The challenge is motivating friends with different
              schedules, interests, and commitment levels to participate
              consistently without making the experience feel like an
              obligation.
            </p>
          </div>
          <div className="relative overflow-hidden rounded-3xl bg-coral p-7 text-white shadow-card sm:p-9">
            <Sparkle className="absolute top-6 right-6 size-8 text-lime" />
            <p className="font-mono text-[11px] tracking-[0.3em] text-white/70 uppercase">
              Key opportunity
            </p>
            <h3 className="mt-3 font-heading text-2xl font-bold sm:text-3xl">
              Transforming social connections into collective action.
            </h3>
            <p className="mt-5 leading-relaxed text-white/85">
              Most social platforms focus on documenting and sharing experiences
              after they happen; we encourage experiences to happen in the first
              place through personalized challenges, shared goals, friendly
              competition, and memories.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

const OTHERS = [
  "Shares experiences after they happen",
  "Generic challenges",
  "Individual goals",
];
const OURS = [
  "Encourages experiences to happen",
  "Challenges tailored to workload, goals and friend groups",
  "Collective and individual goals",
];

function Idea() {
  return (
    <section id="idea" className="px-5 py-24 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Heading n="04" kicker="The idea & how it's novel">
          A weekly bucket list
          <br />
          for your crew<span className="text-coral">.</span>
        </Heading>
        <div className="mt-12 grid gap-12 lg:grid-cols-[1.15fr_1fr] lg:items-start">
          <div>
            <p className="max-w-2xl text-lg leading-relaxed text-ink/70">
              A social app inspired by TikTok's{" "}
              <strong className="font-semibold text-ink">
                24-hour challenge trend
              </strong>
              , where friend groups compete to complete fun, spontaneous, and
              personalized challenges within a set time. Friends can choose or
              generate challenges based on categories like risk-taking,
              adventure, fitness, or professional development, track each
              other's progress, submit photo evidence, and compete on
              leaderboards.
            </p>
            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border-2 border-dashed border-ink/20 p-5">
                <p className="font-mono text-[10px] tracking-[0.25em] text-ink/50 uppercase">
                  Other apps
                </p>
                <ul className="mt-3 flex flex-col gap-2.5 text-sm text-ink/60">
                  {OTHERS.map((t) => (
                    <li key={t} className="flex gap-2">
                      <XIcon className="mt-0.5 size-4 shrink-0" /> {t}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl bg-lime p-5 text-ink shadow-card">
                <p className="font-mono text-[10px] tracking-[0.25em] uppercase">
                  plore<span className="text-coral">.</span>
                </p>
                <ul className="mt-3 flex flex-col gap-2.5 text-sm font-medium">
                  {OURS.map((t) => (
                    <li key={t} className="flex gap-2">
                      <CheckIcon
                        className="mt-0.5 size-4 shrink-0 text-coral"
                        strokeWidth={3}
                      />{" "}
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
          <div className="relative mx-auto flex w-full max-w-sm justify-center gap-4 lg:max-w-none">
            <Polaroid
              src="/pitch/tiktok-1.jpg"
              alt="TikTok 24-hour challenge list video"
              tilt={-4}
              className="w-[46%]"
            />
            <Polaroid
              src="/pitch/tiktok-2.jpg"
              alt="TikTok '5 dudes 24 hours' challenge video"
              tilt={3}
              className="mt-10 w-[46%]"
            />
            <p className="absolute -bottom-8 left-1/2 w-max -translate-x-1/2 rotate-[-3deg] font-hand text-lg text-ink/70">
              the inspiration ↑
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

const FLOWS = [
  [
    "Your week just dropped",
    "Five tailored challenges every Monday, generated from the crew's modes, craziness and workload.",
  ],
  [
    "Capture & earn",
    "Finish a challenge, snap the proof, tag who was there. Everyone tagged earns the XP.",
  ],
  [
    "Compete & remember",
    "Weekly winners, a season crown, Duolingo-style achievements, and a Wrapped-style season recap.",
  ],
];

function Prototype() {
  const scale = usePhoneScale(160, 40, 0.86);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [frameKey, setFrameKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [scenario, setScenario] = useState<ScenarioId | "">("");
  const [active, setActive] = useState<string | null>(null);

  const applyScenario = useCallback(async (id: ScenarioId) => {
    setScenario(id);
    setLoading(true);
    await loadScenario(id);
    setFrameKey((k) => k + 1);
    setLoading(false);
  }, []);
  // Built per call: the driver is just closures, and reading the ref here keeps it out of render.
  const visit = (stop: Stop) => {
    setActive(stop.label);
    return createDriver(() => frameRef.current, applyScenario)(stop);
  };

  return (
    <section
      id="prototype"
      className="scroll-mt-16 px-5 py-24 sm:px-8"
      style={{
        background:
          "radial-gradient(60% 70% at 50% 40%, #ffffff 0%, #f6f3ec 55%, #ece8df 100%)",
      }}
    >
      <div className="mx-auto max-w-6xl">
        <Heading n="05" kicker="What will a prototype look like?">
          It's live. Try it<span className="text-coral">.</span>
        </Heading>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink/70">
          A working, phone-first prototype of plore. Create a crew, get your
          week, complete a challenge with the camera, climb the leaderboard, and
          play the season recap. Pick a starting point, or jump straight to a
          screen.
        </p>

        <div className="mt-12 grid gap-12 lg:grid-cols-[auto_1fr] lg:items-start">
          <div className="mx-auto lg:sticky lg:top-24">
            <PhoneFrame
              frameRef={frameRef}
              frameKey={frameKey}
              loading={loading}
              scale={scale}
            />
          </div>

          <div className="grid gap-10 xl:grid-cols-[minmax(0,28rem)_1fr]">
            <div className="max-w-md">
              <label className="block font-mono text-[11px] tracking-[0.25em] text-ink/55 uppercase">
                Crew scenario
              </label>
              <Select
                value={scenario}
                onValueChange={(v) => applyScenario(v as ScenarioId)}
              >
                <SelectTrigger className="mt-2 h-10 w-full border-ink/10 bg-white text-ink shadow-none">
                  <SelectValue placeholder="Pick a starting point" />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(SCENARIOS) as ScenarioId[]).map((id) => (
                    <SelectItem key={id} value={id}>
                      {SCENARIOS[id].label}
                      <span className="text-muted-foreground">
                        · {SCENARIOS[id].note}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <p className="mt-8 font-mono text-[11px] tracking-[0.25em] text-ink/55 uppercase">
                Jump to a screen
              </p>
              <ul className="mt-2">
                {STOPS.map((s) => (
                  <li key={s.label} className="border-b border-ink/10">
                    <button
                      onClick={() => visit(s)}
                      className={cn(
                        "group flex w-full items-center justify-between py-2.5 text-left text-[15px] transition-colors hover:text-coral",
                        active === s.label && "text-coral",
                      )}
                    >
                      {s.label}
                      <ArrowUpRightIcon className="size-4 text-ink/40 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-coral" />
                    </button>
                  </li>
                ))}
              </ul>
              <button
                onClick={() => {
                  setActive(null);
                  applyScenario("fresh");
                }}
                className="mt-5 flex items-center gap-1.5 text-sm text-ink/55 hover:text-ink"
              >
                <RotateCcwIcon className="size-3.5" /> Reset demo data
              </button>

              <ul className="mt-10 flex flex-col gap-3">
                {FLOWS.map(([t, d], i) => (
                  <li
                    key={t}
                    className="flex gap-4 rounded-2xl bg-white p-4 shadow-card"
                  >
                    <span
                      className={cn(
                        "grid size-9 shrink-0 place-items-center rounded-xl font-heading text-sm font-bold",
                        [
                          "bg-coral text-white",
                          "bg-lavender text-ink",
                          "bg-lime text-ink",
                        ][i],
                      )}
                    >
                      {i + 1}
                    </span>
                    <div>
                      <p className="font-semibold">{t}</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-ink/60">
                        {d}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-sm text-ink/60">
                <a
                  href="/"
                  className="underline underline-offset-2 hover:text-ink"
                >
                  Open full screen
                </a>
              </p>
            </div>
            <BrandMarks />
          </div>
        </div>
      </div>
    </section>
  );
}

/** The two marks, straight from the brand board: the app icon and the wordmark. */
function BrandMarks() {
  return (
    <div className="xl:pt-7">
      <p className="font-mono text-[11px] tracking-[0.25em] text-ink/55 uppercase">
        The marks
      </p>
      <div className="mt-2 grid grid-cols-2 gap-4 xl:grid-cols-1">
        <div className="flex flex-col items-center gap-5 rounded-3xl bg-[#f8f6f0] p-8 shadow-card ring-1 ring-ink/5">
          <img
            src="/pitch/logo-icon.png"
            alt="plore app icon: a white p with a sparkle on coral"
            width={144}
            height={144}
            className="size-28 rounded-[28%] shadow-[0_18px_40px_-18px_rgba(255,104,74,0.7)]"
          />
          <p className="font-mono text-[10px] tracking-[0.25em] text-ink/55 uppercase">
            App icon
          </p>
        </div>
        <div className="flex flex-col items-center gap-5 rounded-3xl bg-[#f8f6f0] p-8 shadow-card ring-1 ring-ink/5">
          <img
            src="/pitch/logo-wordmark.png"
            alt="plore wordmark: Life is better when you play."
            width={548}
            height={206}
            className="w-full max-w-60"
          />
          <p className="font-mono text-[10px] tracking-[0.25em] text-ink/55 uppercase">
            Wordmark
          </p>
        </div>
      </div>
      <p className="mt-4 rotate-[-2deg] font-hand text-lg text-ink/60">
        do it for the story.
      </p>
    </div>
  );
}

const DIRECTIONS = {
  simpler: [
    "Clean: receipt, polaroid, loading screen",
    "Cash register… calculating your week",
    "Print out the challenges; black out / sharpie when completed; your total is…",
    "Sans serif + typewriter type, handwritten annotations",
    "ASCII art graphics, collage aesthetic",
    "Print a receipt of this week or month; share it like Spotify Wrapped",
    "Animations: receipt printing, tasks raining down, crossing things out",
    "Barcode / QR code to share the recap",
  ],
  gamified: [
    "A mascot",
    "Duolingo-style animation that pops up to remind you: finish this task today!",
  ],
};

function Appendix() {
  return (
    <section id="appendix" className="px-5 py-24 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Heading n="06" kicker="Appendix">
          How we got here<span className="text-coral">.</span>
        </Heading>

        <h3 className="mt-14 font-heading text-2xl font-bold">
          Earliest ideation & a potential mascot
        </h3>
        <p className="mt-2 max-w-2xl text-ink/60">
          Notes from the first session, paper sketches, and two early visual
          explorations: GAEM with Ferday, and the Synd mascot concept.
        </p>
        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <Polaroid
            src="/pitch/ideation-notes.jpg"
            alt="Handwritten brainstorm notes on friend-group challenges"
            caption="the first brainstorm."
            tilt={-1.5}
          />
          <Polaroid
            src="/pitch/ideation-sketch.jpg"
            alt="Paper sketches of the app screens and a frog mascot"
            caption="paper sketches."
            tilt={1.5}
          />
          <Polaroid
            src="/pitch/ideation-gaem.jpg"
            alt="GAEM app mockups with the Ferday mascot"
            caption="GAEM, with Ferday."
            tilt={1}
          />
          <Polaroid
            src="/pitch/ideation-mascot.jpg"
            alt="Synd mascot concept sheet"
            caption="Synd mascot concept."
            tilt={-1}
          />
        </div>

        <h3 className="mt-20 font-heading text-2xl font-bold">
          Potential visual directions
        </h3>
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1fr_0.9fr]">
          <div className="rounded-3xl bg-white p-6 shadow-card">
            <p className="font-mono text-[10px] tracking-[0.25em] text-coral uppercase">
              Simpler
            </p>
            <p className="mt-1 text-sm text-ink/55">
              Less gimmicky, more timeless, wider audience.
            </p>
            <ul className="mt-4 flex flex-col gap-2 text-sm leading-relaxed text-ink/75">
              {DIRECTIONS.simpler.map((t) => (
                <li key={t} className="flex gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-coral" />{" "}
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-6">
            <div className="rounded-3xl bg-white p-6 shadow-card">
              <p className="font-mono text-[10px] tracking-[0.25em] text-coral uppercase">
                Gamified / cuter
              </p>
              <ul className="mt-4 flex flex-col gap-2 text-sm leading-relaxed text-ink/75">
                {DIRECTIONS.gamified.map((t) => (
                  <li key={t} className="flex gap-2">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-coral" />{" "}
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-3xl bg-lime p-6 text-ink shadow-card">
              <p className="font-mono text-[10px] tracking-[0.25em] uppercase">
                Name idea
              </p>
              <p className="mt-2 font-heading text-2xl font-bold">
                Reca{" "}
                <span className="text-base font-normal text-ink/60">
                  — Receipt, Record, Recreation
                </span>
              </p>
              <p className="mt-1 text-sm text-ink/70">
                Similar phonetically to "we" (collective).
              </p>
            </div>
            <div className="rounded-3xl bg-ink p-6 text-paper shadow-card">
              <p className="font-mono text-[10px] tracking-[0.25em] text-lime uppercase">
                Alternatively, package it as a mission
              </p>
              <p className="mt-2 text-sm leading-relaxed text-paper/75">
                An envelope. Handwritten, red, stamps. Unpackage your week.
              </p>
            </div>
          </div>
          <Polaroid
            src="/pitch/mission-refs.jpg"
            alt="Mission packaging references: classified folder, envelope, badge"
            caption="mission references."
            tilt={2}
            className="self-start"
          />
        </div>

        <h3 className="mt-20 font-heading text-2xl font-bold">Moodboard</h3>
        <p className="mt-2 max-w-2xl text-ink/60">
          Receipts, risograph texture, stamped type, street posters. The
          tactile, printed feeling we wanted the recap to have.
        </p>
        <div className="mt-8 overflow-hidden rounded-3xl bg-white p-3 shadow-card">
          <img
            src="/pitch/moodboard.jpg"
            alt="Moodboard of receipts, stamped letterforms and posters"
            className="block w-full rounded-2xl"
            loading="lazy"
          />
        </div>

        <h3 className="mt-20 font-heading text-2xl font-bold">
          The receipt concept
        </h3>
        <p className="mt-2 max-w-2xl text-ink/60">
          An early "our APP" direction: your week prints like a receipt,
          finished challenges get struck through, and the week's recap is
          something you can tear off and post. This became the Season Recap and
          shareable season card in plore.
        </p>
        <div className="relative mt-8 overflow-hidden rounded-3xl bg-white p-3 shadow-card">
          <img
            src="/pitch/receipts.jpg"
            alt="Receipt-style app mockups and a printed weekly recap"
            className="block w-full rounded-2xl"
            loading="lazy"
          />
          <StickyNote
            className="absolute right-6 bottom-6 text-sm leading-tight"
            tilt={-6}
          >
            keep going.
          </StickyNote>
        </div>
      </div>
    </section>
  );
}
