import { db as kv } from "../../../../lib/db";
import { generateFresh } from "../../../../lib/generator";
import { getKnownClubId } from "../../../../lib/eaApiServer";

export const maxDuration = 60;

const CLUB_NAME    = "Harare";
const STALE_MS     = 15 * 60 * 1000; // 15 min — client asks refresh route to check for new match

export async function GET(request) {
  const clubId = getKnownClubId(CLUB_NAME);
  if (!clubId) {
    return Response.json({ edition: null, error: "Club ID not configured." });
  }

  const force = new URL(request.url).searchParams.has("force");

  // ── Try cache (skip on ?force) ────────────────────────────────────────────
  if (!force) {
    try {
      const edition = await kv.get("newsroom:latest");
      if (edition) {
        const stale = (Date.now() - edition.publishedAt) >= STALE_MS;
        return Response.json({ edition, stale });
      }
    } catch {
      // Supabase unavailable — fall through and generate live
    }
  }

  // ── Generate (first load or forced) ───────────────────────────────────────
  try {
    const edition = await generateFresh(clubId, CLUB_NAME);
    return Response.json({ edition });
  } catch (err) {
    const msg = err?.message ?? String(err);
    console.error("[newsroom/latest] generation failed:", msg);
    return Response.json({ edition: null, error: msg });
  }
}
