// Detects player joins and departures by diffing EA's current member list
// against the last known roster stored in Supabase KV.
// Called at the start of every newsroom generation so transfers are auto-reported.

import { db as kv } from "./db";

const ROSTER_KEY   = "roster:harare";
// More than this many departures at once = assume EA season reset, not real departures
const MAX_REAL_DEPARTURES = 4;

export async function detectRosterChanges(currentMembers) {
  const current = currentMembers
    .filter((m) => m.name && m.name !== "Unknown")
    .map((m) => ({ name: m.name, position: m.position || "—" }));

  const currentNames = current.map((m) => m.name);

  let stored = [];
  try {
    stored = (await kv.get(ROSTER_KEY)) || [];
  } catch {
    // first run — no stored roster yet
  }

  const storedNames = stored.map((m) => (typeof m === "string" ? m : m.name));
  const isFirstScan = stored.length === 0;

  const joined = current.filter((m) => !storedNames.includes(m.name));
  const departedNames = storedNames.filter((n) => !currentNames.includes(n));

  // Guard against EA season resets wiping the whole squad
  const departed = departedNames.length <= MAX_REAL_DEPARTURES
    ? departedNames.map((name) => {
        const prev = stored.find((m) => (typeof m === "string" ? m : m.name) === name);
        return { name, position: (prev && typeof prev !== "string" ? prev.position : null) || "—" };
      })
    : [];

  // Persist updated roster
  try {
    await kv.set(ROSTER_KEY, current);
  } catch (err) {
    console.error("[rosterTracker] Failed to save roster:", err.message);
  }

  return { joined, departed, isFirstScan };
}
