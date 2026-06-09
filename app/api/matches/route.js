// GET /api/matches?clubId=...
// Syncs latest EA matches into Supabase, then returns the full stored history.
//
// Response always includes a `_sync` object so callers can diagnose problems:
//   { matches: [...], _sync: { eaFetched, upserted, dbTotal, eaError, dbError } }

import { createClient } from "@supabase/supabase-js";
import { getLeagueMatchesServer } from "../../../lib/eaApiServer";
import { normalizeMatch, toArray } from "../../../lib/stats";

function supabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.");
  return createClient(url, key, { auth: { persistSession: false } });
}

// Ensure the matches table exists — runs on every cold start but is a no-op once created.
async function ensureTable(sb) {
  // Supabase doesn't expose DDL via the client library; we rely on the table
  // already existing. If it doesn't, the SELECT below will return an error
  // with code "42P01" (undefined_table) and we surface that clearly.
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const clubId = searchParams.get("clubId");
  if (!clubId) return Response.json({ error: "clubId required" }, { status: 400 });

  const sb   = supabase();
  const sync = { eaFetched: 0, upserted: 0, eaError: null, dbError: null };

  // ── 1. Fetch from EA and upsert new matches ──────────────────────────────
  try {
    const raw   = await getLeagueMatchesServer(clubId);
    const fresh = toArray(raw)
      .map((m) => normalizeMatch(m, clubId))
      .filter((m) => m.matchId != null); // skip any match EA returned without an ID

    sync.eaFetched = fresh.length;

    if (fresh.length > 0) {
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

      const { error: upsertError, count } = await sb
        .from("matches")
        .upsert(rows, { onConflict: "match_id", count: "exact" });

      if (upsertError) {
        sync.eaError = `Upsert failed: ${upsertError.message} (code: ${upsertError.code})`;
        if (upsertError.code === "42P01") {
          sync.eaError =
            "matches table does not exist — run the CREATE TABLE SQL in your Supabase dashboard. " +
            "See the comment in app/api/matches/route.js for the full statement.";
        }
      } else {
        sync.upserted = count ?? fresh.length;
      }
    }
  } catch (err) {
    sync.eaError = err.message;
  }

  // ── 2. Read full history from DB ─────────────────────────────────────────
  const { data, error: selectError } = await sb
    .from("matches")
    .select("*")
    .eq("club_id", String(clubId))
    .order("timestamp", { ascending: false });

  if (selectError) {
    sync.dbError = `${selectError.message} (code: ${selectError.code})`;

    if (selectError.code === "42P01") {
      return Response.json(
        {
          matches: [],
          _sync: { ...sync, dbError: "matches table missing — create it in Supabase first." },
          _tableSetup: `
CREATE TABLE IF NOT EXISTS matches (
  match_id      TEXT PRIMARY KEY,
  club_id       TEXT NOT NULL,
  timestamp     BIGINT NOT NULL,
  opponent_name TEXT,
  opponent_id   TEXT,
  goals_for     INT DEFAULT 0,
  goals_against INT DEFAULT 0,
  result        TEXT,
  players       JSONB DEFAULT '[]',
  top_performer JSONB,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matches_club_id_timestamp ON matches (club_id, timestamp DESC);
ALTER TABLE matches DISABLE ROW LEVEL SECURITY;
          `.trim(),
        },
        { status: 200 }
      );
    }

    return Response.json({ matches: [], _sync: sync }, { status: 500 });
  }

  const matches = (data || []).map((row) => ({
    matchId:      row.match_id,
    timestamp:    row.timestamp,
    opponentName: row.opponent_name,
    opponentId:   row.opponent_id,
    goalsFor:     row.goals_for,
    goalsAgainst: row.goals_against,
    result:       row.result,
    players:      row.players || [],
    topPerformer: row.top_performer,
  }));

  sync.dbTotal = matches.length;

  return Response.json({ matches, _sync: sync });
}
