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

  // ── Crest hunt: look inside match clubs data + dedicated endpoint ─────────
  try {
    const { getKnownClubId } = await import("../../../lib/eaApiServer");
    const clubId = getKnownClubId("Harare");
    const id = String(clubId);
    const RELAY = "https://r.jina.ai/";

    async function rawEA(path) {
      const res = await fetch(`${RELAY}https://proclubs.ea.com/api/fc/${path}`, {
        headers: { "X-Return-Format": "text", Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(12000),
      });
      const text = await res.text();
      return JSON.parse(text.trim().replace(/^```(?:json)?\s*/i,"").replace(/\s*```\s*$/i,""));
    }

    const results = {};

    // 1) Look at the club entry inside the first match response
    try {
      const matches = await rawEA(`clubs/matches?platform=common-gen5&matchType=leagueMatch&clubIds=${clubId}`);
      const firstMatch = Array.isArray(matches) ? matches[0] : Object.values(matches)[0];
      const clubEntry = firstMatch?.clubs?.[id] || {};
      results.matchClubEntry = {
        allKeys: Object.keys(clubEntry),
        kitRelated: Object.fromEntries(
          Object.entries(clubEntry).filter(([k]) => /kit|crest|skin|image|logo|badge|avatar|custom/i.test(k))
        ),
        detailsKeys: Object.keys(clubEntry.details || {}),
        detailsKitRelated: Object.fromEntries(
          Object.entries(clubEntry.details || {}).filter(([k]) => /kit|crest|skin|image|logo|badge|avatar|custom/i.test(k))
        ),
      };
    } catch (e) { results.matchClubEntry = `ERROR: ${e.message}`; }

    // 2) Dedicated crest images endpoint
    try {
      const json = await rawEA(`clubs/crestImages?platform=common-gen5&clubIds=${clubId}`);
      results.crestImages = json;
    } catch (e) { results.crestImages = `ERROR: ${e.message}`; }

    // 3) overallStats endpoint
    try {
      const json = await rawEA(`clubs/overallStats?platform=common-gen5&clubIds=${clubId}`);
      const arr = Array.isArray(json) ? json : Object.values(json);
      const rec = arr[0] || {};
      results.overallStats = { allKeys: Object.keys(rec), rawRecord: rec };
    } catch (e) { results.overallStats = `ERROR: ${e.message}`; }

    // 4) clubs/info — full dump to see all available fields
    try {
      const json = await rawEA(`clubs/info?platform=common-gen5&clubIds=${clubId}`);
      const arr = Array.isArray(json) ? json : Object.values(json);
      const rec = arr[0] || {};
      results.clubInfo = { allKeys: Object.keys(rec), rawRecord: rec };
    } catch (e) { results.clubInfo = `ERROR: ${e.message}`; }

    out.crestHunt = results;
  } catch (e) {
    out.crestHunt = `ERROR: ${e.message}`;
  }

  // ── EA members ────────────────────────────────────────────────────────────
  try {
    const { getKnownClubId, getMemberSeasonStatsServer } = await import("../../../lib/eaApiServer");
    const { normalizeMember } = await import("../../../lib/stats");
    const { toArray } = await import("../../../lib/eaApi");
    const clubId = getKnownClubId("Harare");
    const raw = await getMemberSeasonStatsServer(clubId);
    const rawArr = toArray(raw);
    const members = rawArr.map(normalizeMember);
    out.members = `ok — ${members.length} members fetched`;

    // Raw rating fields — shows exactly what EA returns before normalisation
    out.rawRatings = rawArr.slice(0, 8).map((m) => ({
      name: m.playername ?? m.name,
      rating:         m.rating,
      ratingAve:      m.ratingAve,
      proOverall:     m.proOverall,
      proOverallStr:  m.proOverallStr,
      // normalised value we display:
      displayed: normalizeMember(m).rating,
    }));
  } catch (e) {
    out.members = `ERROR: ${e.message}`;
  }

  // ── Brief building (no AI) ────────────────────────────────────────────────
  try {
    const { getKnownClubId, getLeagueMatchesServer, getMemberSeasonStatsServer } = await import("../../../lib/eaApiServer");
    const { buildMatchHistory, computeHotAndCold, computeMvpRanking, normalizeMember } = await import("../../../lib/stats");
    const { buildNewsroomBriefs } = await import("../../../lib/newsroom");
    const { toArray } = await import("../../../lib/eaApi");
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
    });
    out.briefs = `ok — ${briefs.length} briefs: ${briefs.map((b) => b.category).join(", ")}`;
  } catch (e) {
    out.briefs = `ERROR: ${e.message}`;
  }

  return Response.json(out, { headers: { "Cache-Control": "no-store" } });
}
