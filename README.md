# plore

**Life is better when you play.** Weekly challenge bucket lists for your friend group: complete them together, climb the crew leaderboard, and get a season recap of everything you did.

Built with React 19, Vite, Tailwind v4 and [shadcn/ui](https://ui.shadcn.com) (Radix). Mobile-first; on desktop it renders in a phone-width column.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
```

Open **`/pitch/`** for the COGS123 Phase 1 pitch as a website: every slide as a section, in order, with the live prototype embedded in the "What will a prototype look like?" section. Slide images live in `public/pitch/`.

Open **`/preview/`** on a laptop for the presentation view: the app runs inside a phone frame, with demo scenarios and shortcuts to every flow. Phones visiting `/preview/` are sent straight to the app.

## Live classroom demo

A 15-minute round for a room of ~15 people, synced through Supabase (project `xucereijpvrfppjzunhh`; schema in `supabase/live-demo.sql`).

- **`/host/`** on the projector laptop: open a lobby (round length, survey link), show the QR, drop balanced teams of 3–5, start the round, drop flash quests, end it, and show results plus a survey QR.
- **`/play/?s=CODE`** on phones: join with a first name, onboarding while waiting, a full-screen team color to find your crew, the York Hall quest list with photo proof, live toasts, and results with the survey link.

Late joiners go to the smallest team. Posts only count while the clock runs (enforced in the database). Code: `src/live/*`.

**Photo referee (Wizard of Oz).** Players see an "AI referee", but every photo goes into a queue (`ai_status = 'pending'`, set by a database trigger) and earns XP only after someone approves it. Rejections are sent back to the crew with a reason so they can retake the photo. There are two ways to referee:

- Claude in a Claude Code session: `node scripts/referee/watch.ts <photo-dir>` prints one line per waiting photo and saves the image. `node scripts/referee/judge.ts pass|no <id> "<reason>"` records the verdict.
- The presenter: the **Referee queue** button on `/host/` opens a slide-out with Pass / No buttons. It stays off the projected page.

Every verdict is logged in `demo_attempts` for the evaluation. Schema: `supabase/live-demo-referee.sql`.

**Reactions.** Players react to any crew's approved photo from a live feed on their phone (🔥 😂 😍 👏 🤯). The posting crew gets a notification, the projector shows counts, and the recap gives the most-reacted photo a Crowd favorite slide. Schema: `supabase/live-demo-reactions.sql`.

## What's in it

- **Onboarding**: create a crew (name, modes, craziness, workload, season length) or join with a code.
- **Your week**: a generated bucket list tailored to the crew's modes (Social / Academic / Health / Wildcard), craziness (Chill / Spicy / Unhinged) and workload (Light / Normal / Exam week). Progress steppers for counted goals (steps, study hours, pages).
- **Capture**: live camera (or gallery upload) for photo-proof challenges, then caption, place, and tagging crewmates, who earn the XP too.
- **Build your week** (the + button): regenerate the week, pull from the challenge bank (including a sponsored side quest), or write your own.
- **Crew**: weekly / season / all-time leaderboards, podium, weekly winners, season awards (MVP, Social Butterfly, Big Brain, Touched Grass, Chaos Agent, Explorer), hall of fame for past seasons.
- **Memories**: every completed challenge is saved permanently as a polaroid, and can be shared.
- **Multiple crews**: be in as many groups as you like. Switch from the crew name on Home or Crew, or from Profile → Your crews. Each crew has its own week, leaderboard, memories and plore+ pass; your profile spans all of them.
- **Profile**: photo from your camera roll, level and streak across every crew, a trophy case (weekly wins, season crowns, season awards), and Duolingo-style leveled achievements.
- **Season recap**: a Wrapped-style story (challenges completed, new places, hours outside, top memories, MVP), a shareable season card (PNG), and an exportable recap video (plore+).
- **plore+**: Premium Group Pass ($8.99/mo or $24.99/semester) and one-off recaps.
- **Campus & org plans** (Profile → For clubs & campuses, or from plore+): Club $149, Org $299 and Campus $499 per semester, with an early-access request form. Requests are saved on the device.

## Preview-build limitations

There is no backend yet, so:

- All data lives on the device (IndexedDB). Nothing syncs between phones.
- Demo friends' activity is simulated. Joining with any 6-character code drops you into a sample crew that's mid-season.
- Purchases are simulated, and no payment is taken.
- Settings → **Drop next week now** fast-forwards a week for testing.

The camera needs a secure origin: `localhost` works, but a phone hitting your LAN IP over plain HTTP will fall back to gallery upload.

## Code map

- `src/lib/data.ts`: types, modes, challenge bank
- `src/lib/generate.ts`: week generation (weighted by modes, craziness and workload), friend simulation, dates
- `src/lib/store.ts`: persisted zustand store (crew, week, XP events, memories, rollover)
- `src/lib/stats.ts`: standings, recap numbers, awards, levels, streaks, weekly winners
- `src/lib/achievements.ts`: achievement definitions, levels, and profile totals across crews
- `src/lib/recap-render.ts`: canvas renderer for the recap story, share card and video export
- `src/screens/*`: Welcome/onboarding, Home, Capture, Crew, Memories, Profile
- `src/components/ui/*`: shadcn/ui components (slider thumb enlarged for touch)
