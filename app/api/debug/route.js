export async function GET() {
  const out = {};

  // ── Env vars ──────────────────────────────────────────────────────────────
  out.hasAnthropicKey = !!process.env.ANTHROPIC_API_KEY;
  out.hasSupabaseUrl  = !!process.env.SUPABASE_URL;
  out.hasSupabaseKey  = !!(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY);
  out.anthropicModel  = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6 (default)";

  // ── Supabase: read ────────────────────────────────────────────────────────
  try {
    const { db } = await import("../../../lib/db");
    const edition = await db.get("newsroom:latest");
    if (edition) {
      const ageMin = Math.round((Date.now() - edition.publishedAt) / 60000);
      out.supabase = `ok — edition cached (${edition.articles?.length ?? 0} articles, ${edition.fanReactions?.length ?? 0} reactions, ${ageMin}m old, matchId=${edition.latestMatchId})`;
    } else {
      out.supabase = "ok — connected but no edition stored yet";
    }
  } catch (e) {
    out.supabase = `ERROR: ${e.message}`;
  }

  // ── EA API via Jina ───────────────────────────────────────────────────────
  try {
    const { getKnownClubId, getLeagueMatchesServer } = await import("../../../lib/eaApiServer");
    const clubId = getKnownClubId("Harare");
    out.clubId = clubId;
    const raw = await getLeagueMatchesServer(clubId);
    const { buildMatchHistory } = await import("../../../lib/stats");
    const { toArray } = await import("../../../lib/eaApi");
    const history = buildMatchHistory(toArray(raw), clubId, 5);
    if (history.length === 0) {
      out.ea = "ok — fetched but 0 matches after normalisation (club may have no league games)";
    } else {
      const summary = history.map((m) => `${m.result}${m.goalsFor}-${m.goalsAgainst}vs${m.opponentName}`).join(", ");
      out.ea = `ok — ${history.length} matches: ${summary}`;
    }
  } catch (e) {
    out.ea = `ERROR: ${e.message}`;
  }

  // ── EA members ────────────────────────────────────────────────────────────
  try {
    const { getKnownClubId, getMemberSeasonStatsServer } = await import("../../../lib/eaApiServer");
    const { normalizeMember } = await import("../../../lib/stats");
    const { toArray } = await import("../../../lib/eaApi");
    const clubId = getKnownClubId("Harare");
    const raw = await getMemberSeasonStatsServer(clubId);
    const members = toArray(raw).map(normalizeMember);
    out.members = `ok — ${members.length} members fetched`;
  } catch (e) {
    out.members = `ERROR: ${e.message}`;
  }

  // ── Brief building (no AI) ────────────────────────────────────────────────
  try {
    const { getKnownClubId, getLeagueMatchesServer, getMemberSeasonStatsServer } = await import("../../../lib/eaApiServer");
    const { buildMatchHistory, computeHotAndCold, computeMvpRanking, normalizeMember } = await import("../../../lib/stats");
    const { buildNewsroomBriefs } = await import("../../../lib/newsroom");
    const { toArray } = await import("../../../lib/eaApi");
    const { TRANSFERS } = await import("../../../lib/transfers");
    const clubId = getKnownClubId("Harare");
    const [matchesRes, membersRes] = await Promise.allSettled([
      getLeagueMatchesServer(clubId),
      getMemberSeasonStatsServer(clubId),
    ]);
    const matchHistory = buildMatchHistory(toArray(matchesRes.value ?? []), clubId, 10);
    const members = toArray(membersRes.value ?? []).map(normalizeMember);
    const briefs = buildNewsroomBriefs({
      clubName: "Harare",
      matchHistory,
      members,
      mvpRanking: computeMvpRanking(matchHistory),
      hotAndCold: computeHotAndCold(matchHistory),
      transfers: TRANSFERS,
    });
    out.briefs = `ok — ${briefs.length} briefs: ${briefs.map((b) => b.category).join(", ")}`;
  } catch (e) {
    out.briefs = `ERROR: ${e.message}`;
  }

  return Response.json(out, { headers: { "Cache-Control": "no-store" } });
}
