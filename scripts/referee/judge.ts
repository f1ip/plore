// Records a referee verdict, exactly like the host screen's Pass / No buttons.
// Usage: node scripts/referee/judge.ts pass|no <completion-id> "<one-line reason the crew sees>"
import { db } from "./client.ts"

const [verdict, id, ...words] = process.argv.slice(2)
const reason = words.join(" ").trim()
if (!["pass", "no"].includes(verdict) || !id || !reason) {
  console.error('usage: judge.ts pass|no <completion-id> "<reason>"')
  process.exit(1)
}

const { data: c, error } = await db.from("demo_completions").select("*").eq("id", id).maybeSingle()
if (error || !c) {
  console.error(error?.message ?? "no such post (taken back by the player?)")
  process.exit(1)
}
if (c.ai_status !== "pending") {
  console.log(`already ruled: ${c.ai_status}`)
  process.exit(0)
}
const approved = verdict === "pass"
// A rejected photo stays on its verdict for the recap's blooper reel.
const photo = approved ? null : (await db.from("demo_photos").select("data").eq("completion_id", id).maybeSingle()).data?.data ?? null
const attempt = await db.from("demo_attempts").insert({
  session_code: c.session_code,
  team: c.team,
  quest_id: c.quest_id,
  player_id: c.player_id,
  approved,
  reason,
  photo,
})
if (attempt.error) throw new Error(attempt.error.message)
const write = approved
  ? await db.from("demo_completions").update({ ai_status: "approved", ai_reason: reason }).eq("id", id)
  : await db.from("demo_completions").delete().eq("id", id)
if (write.error) throw new Error(write.error.message)
console.log(`${approved ? "PASSED" : "REJECTED"} ${id}: ${reason}`)
