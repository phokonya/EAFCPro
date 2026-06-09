// POST /api/matches/sync  — or GET (called by Vercel cron)
// Forces an EA → Supabase match sync for the Harare club.
// Returns a plain status object so cron logs are readable.

import { createClient } from "@supabase/supabase-js";
import { getLeagueMatchesServer, getKnownClubId } from "../../../../lib/eaApiServer";
import { normalizeMatch, toArray } from "../../../../lib/stats";

const CLUB_NAME = "Harare";

function supabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase env vars not set.");
  return createClient(url, key, { auth: { persistSession: false } });
}

async function syncMatches() {
  const clubId = getKnownClubId(CLUB_NAME);
  if (!clubId) throw new Error(`Club ID not found for "${CLUB_NAME}"`);

  const sb  = supabase();
  const raw = await getLeagueMatchesServer(clubId);

  const fresh = toArray(raw)
    .map((m) => normalizeMatch(m, clubId))
    .filter((m) => m.matchId != null);

  if (fresh.length === 0) return { synced: 0, message: "EA returned 0 matches" };

  const rows = fresh.map((m) => ({
    match_id:      String(m.matchId),
    club_id:       String(clubId),
    timestamp:     m.timestamp,
    opponent_name: m.opponentName,
    opponent_id:   m.opponentId ? String(m.opponentId) : null,
    goals_for:     m.goalsFor,
    goals_against: m.goalsAgainst,
    result:        m.result,
    players:       m.players,
    top_performer: m.topPerformer,
  }));

  const { error, count } = await sb
    .from("matches")
    .upsert(rows, { onConflict: "match_id", count: "exact" });

  if (error) throw new Error(`Upsert: ${error.message} (${error.code})`);

  // Get updated total
  const { count: total } = await sb
    .from("matches")
    .select("*", { count: "exact", head: true })
    .eq("club_id", String(clubId));

  return { eaFetched: fresh.length, upserted: count ?? fresh.length, dbTotal: total ?? "?" };
}

export async function GET() {
  try {
    const result = await syncMatches();
    console.log("[sync cron]", result);
    return Response.json({ ok: true, ...result });
  } catch (err) {
    console.error("[sync cron] failed:", err.message);
    return Response.json({ ok: false, error: err.message }, { status: 500 });
  }
}

export async function POST() {
  return GET();
}
