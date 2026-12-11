// Streams the referee queue: one line per photo waiting for a verdict, with the photo saved to disk.
// Usage: node scripts/referee/watch.ts <photo-dir>
import { mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"

import { questById, teamStyle } from "../../src/live/quests.ts"
import { db } from "./client.ts"

const dir = process.argv[2] ?? "referee-photos"
mkdirSync(dir, { recursive: true })
const announced = new Set<string>()

async function tick() {
  const { data, error } = await db
    .from("demo_completions")
    .select("id, session_code, team, quest_id, caption, created_at")
    .eq("ai_status", "pending")
    .order("created_at")
  if (error) return console.log(`ERROR ${error.message}`)
  for (const c of data) {
    if (announced.has(c.id)) continue
    const { data: photo } = await db.from("demo_photos").select("data").eq("completion_id", c.id).maybeSingle()
    if (!photo) continue // uploading; next tick
    announced.add(c.id)
    const file = join(dir, `${c.id}.jpg`)
    writeFileSync(file, Buffer.from(photo.data.split(",")[1], "base64"))
    const quest = questById(c.quest_id)
    console.log(
      `PENDING id=${c.id} session=${c.session_code} team=${c.team} quest="${quest?.title}" needs="${quest?.check}" ` +
        `crew_color=${teamStyle(c.team).label} ` +
        `caption=${JSON.stringify(c.caption ?? "")} photo=${file}`,
    )
  }
}

console.log(`watching the referee queue; photos go to ${dir}`)
await tick()
setInterval(tick, 2500)
