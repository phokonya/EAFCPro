import { db as kv } from "../../../../lib/db";
import { generateFresh } from "../../../../lib/generator";
import { getKnownClubId, getLeagueMatchesServer } from "../../../../lib/eaApiServer";
import { buildMatchHistory } from "../../../../lib/stats";
import { toArray } from "../../../../lib/eaApi";

export const maxDuration = 60;

const CLUB_NAME = "Harare";
const ONE_HOUR_MS = 60 * 60 * 1000;
const DEBOUNCE_MS  = 2 * 60 * 1000; // skip if regenerated < 2 min ago (concurrent request guard)

export async function POST() {
  const clubId = getKnownClubId(CLUB_NAME);
  if (!clubId) {
    return Response.json({ ok: false, error: "Club ID not configured." });
  }

  // Read the stored edition
  let stored = null;
  try {
    stored = await kv.get("newsroom:latest");
  } catch (err) {
    return Response.json({ ok: false, error: `DB read failed: ${err?.message}` });
  }

  // Debounce: don't regenerate if we just did (within last 2 min)
  if (stored && (Date.now() - stored.publishedAt) < DEBOUNCE_MS) {
    return Response.json({ ok: true, skipped: true, reason: "just refreshed" });
  }

  // Check EA for a new match — only costs one Jina relay call
  let latestMatchId = null;
  try {
    const raw = await getLeagueMatchesServer(clubId);
    const history = buildMatchHistory(toArray(raw), clubId, 1);
    latestMatchId = history[0]?.matchId ?? null;
  } catch {
    // EA unreachable — fall back to time-based decision
  }

  const newMatch  = latestMatchId !== null &&
    String(stored?.latestMatchId ?? "") !== String(latestMatchId);
  const hourlyDue = !stored || (Date.now() - stored.publishedAt) >= ONE_HOUR_MS;

  if (!newMatch && !hourlyDue) {
    return Response.json({ ok: true, skipped: true, reason: "no new match, edition is fresh" });
  }

  // ── Generate ──────────────────────────────────────────────────────────────
  try {
    const edition = await generateFresh(clubId, CLUB_NAME);
    return Response.json({
      ok: true,
      publishedAt: edition.publishedAt,
      reason: newMatch ? "new match" : "hourly refresh",
    });
  } catch (err) {
    console.error("[refresh] Generation failed:", err?.message);
    return Response.json({ ok: false, error: err?.message ?? "Generation failed." }, { status: 500 });
  }
}
