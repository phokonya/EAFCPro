// Server-only: full EA → Anthropic generation pipeline.
// Every step logs and throws a descriptive error so the caller can surface it.

import { db as kv } from "./db";
import { generateEdition, generateFanReactions } from "./newsroomGenerator";
import { getLeagueMatchesServer, getMemberSeasonStatsServer } from "./eaApiServer";
import { buildMatchHistory, computeHotAndCold, computeMvpRanking, normalizeMember } from "./stats";
import { buildNewsroomBriefs } from "./newsroom";
import { toArray } from "./eaApi";
import { TRANSFERS } from "./transfers";
import { detectRosterChanges } from "./rosterTracker";

export async function generateFresh(clubId, clubName) {
  // ── Step 1: fetch EA data in parallel ────────────────────────────────────
  const [matchesRes, membersRes] = await Promise.allSettled([
    getLeagueMatchesServer(clubId),
    getMemberSeasonStatsServer(clubId),
  ]);

  if (matchesRes.status === "rejected") {
    throw new Error(`Step 1 – EA matches: ${matchesRes.reason?.message ?? matchesRes.reason}`);
  }

  const rawMatches = toArray(matchesRes.value);
  const rawMembers = membersRes.status === "fulfilled" ? toArray(membersRes.value) : [];

  // ── Step 2: normalise ─────────────────────────────────────────────────────
  const matchHistory = buildMatchHistory(rawMatches, clubId, 10);
  const members      = rawMembers.map(normalizeMember);

  // ── Step 2b: detect roster changes ───────────────────────────────────────
  let rosterChanges = { joined: [], departed: [], isFirstScan: false };
  try {
    rosterChanges = await detectRosterChanges(members);
  } catch (err) {
    console.error("[generator] Roster tracking failed:", err.message);
  }

  // Shape detected changes into the same format as manual TRANSFERS entries
  const detectedTransfers = [
    ...rosterChanges.joined.map((p, i) => ({
      id:       `auto-in-${Date.now()}-${i}`,
      type:     "in",
      name:     p.name,
      position: p.position,
      note:     "Detected automatically from EA squad update.",
    })),
    ...rosterChanges.departed.map((p, i) => ({
      id:       `auto-out-${Date.now()}-${i}`,
      type:     "out",
      name:     p.name,
      position: p.position,
      note:     "No longer appears in EA's squad data.",
    })),
  ];

  if (matchHistory.length === 0) {
    throw new Error("Step 2 – No league matches found. Play at least one league game first!");
  }

  // ── Step 3: build briefs ──────────────────────────────────────────────────
  let briefs;
  try {
    briefs = buildNewsroomBriefs({
      clubName, matchHistory, members,
      mvpRanking: computeMvpRanking(matchHistory),
      hotAndCold: computeHotAndCold(matchHistory),
      transfers:  [...TRANSFERS, ...detectedTransfers],
    });
  } catch (err) {
    throw new Error(`Step 3 – brief builder: ${err.message}`);
  }

  if (!briefs.length) {
    throw new Error("Step 3 – brief builder returned 0 briefs (no usable match data).");
  }

  // ── Step 4: AI generation ─────────────────────────────────────────────────
  let articles, fanReactions;
  try {
    [articles, fanReactions] = await Promise.all([
      generateEdition(clubName, briefs),
      generateFanReactions(clubName, matchHistory, members),
    ]);
  } catch (err) {
    throw new Error(`Step 4 – AI generation: ${err.message}`);
  }

  const edition = {
    articles,
    fanReactions,
    publishedAt:   Date.now(),
    clubName,
    latestMatchId: matchHistory[0]?.matchId != null ? String(matchHistory[0].matchId) : null,
  };

  // ── Step 5: persist (best-effort — content is still returned if this fails) ─
  try {
    await kv.set("newsroom:latest", edition);
  } catch (err) {
    console.error("[generator] Step 5 – Supabase write failed:", err.message);
    // Don't throw — caller still gets the edition to show the user
  }

  return edition;
}
